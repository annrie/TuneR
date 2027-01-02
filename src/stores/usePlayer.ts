import { defineStore } from 'pinia'
import type { Station } from '../types'
import { fetchIcyMetadata } from '../utils/icyMetadata'
import { markStationPlayable } from '../utils/codecSupport'

let icecastPlayer: any = null

// 音声要素は2つ持つ。片方で再生し、もう片方は接続を張り直すときの待機に使う。
// WebKitは終わりのないストリームの受信データを、接続が続くかぎりプロセス内に溜め込む
// （2027-01-02 実測: 320kbpsの局で約870MB/時）。srcを外すと解放されるため、
// 長く鳴らしているときは待機側で新しい接続を始め、鳴り始めてから入れ替える
const audioElements = typeof window !== 'undefined' ? [new Audio(), new Audio()] : []
// いま鳴らしている要素。入れ替えで指す先が変わる
let nativeAudio: HTMLAudioElement | null = audioElements[0] ?? null

// 再生断の診断ログ: どのイベントが発火するかで
// CPU起因（waiting/stalled）・接続喪失（error/ended）・OS抑制（suspend）を切り分ける
for (const el of audioElements) {
  const events = ['playing', 'waiting', 'stalled', 'suspend', 'ended', 'pause', 'error'] as const
  for (const ev of events) {
    el.addEventListener(ev, () => {
      const role = el === nativeAudio ? 'audio' : 'standby'
      const err =
        ev === 'error' && el.error ? ` code=${el.error.code} message=${el.error.message}` : ''
      console.info(
        `[${role}] ${ev} readyState=${el.readyState} networkState=${el.networkState}${err}`
      )
    })
  }
}

// フォールバック経路(Rust経由のICY取得)のポーリングタイマー。
// IcecastMetadataPlayer が使えない環境では1回しか曲名を取れず固定化するため、
// 一定間隔で再取得して曲名を更新する。
let metadataTimer: ReturnType<typeof setInterval> | null = null
const METADATA_POLL_MS = 20_000

// IcecastMetadataPlayer は CORS で弾かれても内部で HTML5 再生に切り替えて
// play() を成功扱いにするため、「成功したがメタデータが一切来ない」状態になりうる。
// 一定時間 nowPlaying が空のままならフォールバックのポーリングを起動する。
const METADATA_WATCHDOG_MS = 10_000

// 再生断ウォッチドッグ & 自動再接続:
// WKWebViewは接続断時に error/ended を発火せず無音のまま「再生中」で固まる
// ことがあるため、イベントだけに頼らず timeupdate の停滞を一次検知に使う。
const STALL_TIMEOUT_MS = 10_000
const STALL_CHECK_MS = 2_000
// 再接続のバックオフ間隔。使い切ったら諦めて streamStatus を 'error' に落とす
// （局側の長時間障害ではリトライし続けても無駄なため）
const RECONNECT_DELAYS_MS = [1_000, 2_000, 5_000, 10_000, 30_000]

let stallTimer: ReturnType<typeof setInterval> | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let reconnectAttempt = 0
let lastProgressAt = 0
let lastMediaTime = -1
let watchdogAttached = false
// play() 実行中カウンタ。表示復帰時のkickが進行中の再接続と二重にならないようにする
let playsInFlight = 0

// 接続の張り直し（溜まった受信データの解放）:
// 間隔を短くするほどメモリは抑えられるが、入れ替えのたびに音が数秒ぶん飛ぶか重なる。
// 動作確認では VITE_STREAM_REFRESH_MS / VITE_STREAM_SETTLE_MS を付けてビルドすると短くできる
const REFRESH_INTERVAL_MS = Number(import.meta.env.VITE_STREAM_REFRESH_MS) || 30 * 60_000
// 接続した直後に広告を流す局があるため、待機側はしばらく消音のまま流してから入れ替える
const REFRESH_SETTLE_MS = Number(import.meta.env.VITE_STREAM_SETTLE_MS) || 30_000
// 待機側が鳴らなかったときに、次に試すまでの間隔
const REFRESH_RETRY_MS = 5 * 60_000

let refreshDueAt = 0
// 待機中の接続。入れ替えるか捨てるまでのあいだだけ存在する
let standby: {
  el: HTMLAudioElement
  startedAt: number
  firstProgressAt: number | null
  lastProgressAt: number
  lastTime: number
} | null = null

// 待機側の再生位置を記録し、直近まで実際に前進しているかを返す
function isStandbyFlowing(now: number, withinMs: number): boolean {
  if (!standby) return false
  const { el } = standby
  if (el.currentTime > standby.lastTime) {
    standby.lastTime = el.currentTime
    standby.lastProgressAt = now
    standby.firstProgressAt ??= now
  }
  return (
    standby.firstProgressAt !== null &&
    now - standby.lastProgressAt <= withinMs &&
    !el.paused && !el.ended && !el.error
  )
}

// 接続を切り、溜まった受信データを解放する。pause() だけでは受信が続く
function releaseStream(el: HTMLAudioElement) {
  el.pause()
  el.removeAttribute('src')
  el.load()
}

// 再接続待機中のサスペンド防止:
// 音が止まると WebKit は非表示ウィンドウのページごとサスペンドし、バックオフの
// タイマーが発火せず「再接続中」のまま凍結する（ミニプレイヤー運用時に実測。
// アプリ活性化では解けず、ウィンドウ再表示でのみ復帰する可視性駆動のサスペンド）。
// 再接続中だけ不可聴のループを鳴らして audible 扱いを維持し、機構を動かし続ける。
let keepAliveAudio: HTMLAudioElement | null = null

// ±1LSB の矩形波WAV(8bit/8kHz/1秒)を生成する。完全な無音サンプルは
// 無音検出で audible 扱いから外れる恐れがあるため、非ゼロかつ不可聴の振幅にする
function createKeepAliveWavUrl(): string {
  const sampleRate = 8000
  const samples = sampleRate
  const buf = new ArrayBuffer(44 + samples)
  const v = new DataView(buf)
  const ascii = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(offset + i, s.charCodeAt(i))
  }
  ascii(0, 'RIFF')
  v.setUint32(4, 36 + samples, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true) // PCM
  v.setUint16(22, 1, true) // mono
  v.setUint32(24, sampleRate, true)
  v.setUint32(28, sampleRate, true)
  v.setUint16(32, 1, true)
  v.setUint16(34, 8, true)
  ascii(36, 'data')
  v.setUint32(40, samples, true)
  const pcm = new Uint8Array(buf, 44)
  for (let i = 0; i < samples; i++) pcm[i] = 128 + (i % 2)
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

function startKeepAlive() {
  if (!keepAliveAudio) {
    keepAliveAudio = new Audio(createKeepAliveWavUrl())
    keepAliveAudio.loop = true
    // iOSではvolume書き込みが無視されるが、±1LSBなのでフル音量でも実質無音
    keepAliveAudio.volume = 0.05
  }
  keepAliveAudio.play().catch(e => console.warn('[keepalive] play failed:', e))
}

function stopKeepAlive() {
  keepAliveAudio?.pause()
}

export type StreamStatus = 'idle' | 'playing' | 'reconnecting' | 'error'

export const usePlayerStore = defineStore('player', {
  state: () => ({
    currentStation: null as Station | null,
    isPlaying: false,
    volume: 0.8,
    nowPlaying: '' as string,
    streamStatus: 'idle' as StreamStatus,
    // 本番ビルドはコンソールが見えないため、直近のMediaErrorコードを
    // UIに出せるよう保持する（1:ABORTED 2:NETWORK 3:DECODE 4:SRC_NOT_SUPPORTED）
    lastErrorCode: null as number | null,
  }),
  actions: {
    async play(station: Station, opts?: { reconnect?: boolean }) {
      // 実行中カウンタは例外でも必ず戻す（残ると表示復帰時のkickが無効化される）。
      // 進行中の再接続に error イベント由来の次試行が重なる等で play() は稀に
      // 並行しうるため、boolean ではなくカウンタで管理する
      playsInFlight++
      try {
        // ライブストリームは pause() で接続を切る（srcを外す）ため、
        // 同一局の再開でも常に接続を張り直す。分岐をなくして状態の食い違いも防ぐ。
        const isNewStation = this.currentStation?.stationuuid !== station.stationuuid
        this.currentStation = station
        if (isNewStation) this.nowPlaying = ''
        this.stopMetadataPolling()
        // 旧ストリームのストール監視が後段のasync初期化中に誤発火し、
        // 新しい局への再接続を予約してしまわないよう先に止める（後で張り直す）
        this.stopStallWatchdog()
        this.cancelStandby()

        // 手動再生では再接続の試行回数をリセットする（自動再接続からの呼び出しでは維持）
        if (!opts?.reconnect) {
          reconnectAttempt = 0
          this.cancelReconnect()
          this.lastErrorCode = null
        }
        this.setStreamStatus(opts?.reconnect ? 'reconnecting' : 'playing')
        this.attachWatchdog()

        if (icecastPlayer) {
          icecastPlayer.stop()
          icecastPlayer = null
        }

        // 1. ネイティブ Audio で即座に再生
        if (nativeAudio) {
          // 同一URLをsrcに再代入しても、停止中に死んだ接続やリダイレクト解決結果
          // などの古いリソース状態が要素内に残り、再開が失敗し続けることがある
          // （「別の局に切り替えて戻すと直る」= リソースの強制入れ替えと同じ効果を
          // 1回のplay()内で再現するため、一旦srcを外してload()で確実に破棄する）
          releaseStream(nativeAudio)
          nativeAudio.src = station.url_resolved
          nativeAudio.load()
          nativeAudio.volume = this.volume
          // 前ストリームの再生位置を基準に残すと、位置リセットのイベントが
          // 発火しない環境で新ストリームの前進を検知できなくなるため初期化する
          lastMediaTime = -1
          refreshDueAt = Date.now() + REFRESH_INTERVAL_MS
          nativeAudio.play().catch(e => console.error('Native playback error:', e))
        }

        // 2. IcecastMetadataPlayer でメタデータ取得
        // tauri:// プロトコルでは Worker が使えないため動的インポートで遅延ロード。
        // この play() 呼び出し中にメタデータが届いたかをウォッチドッグ判定に使う
        let metadataArrived = false
        try {
          const { default: IcecastMetadataPlayer } = await import('icecast-metadata-player')
          const player = new IcecastMetadataPlayer(station.url_resolved, {
            onMetadata: (metadata: any) => {
              // 局切替後に旧プレイヤーの残イベントが届いても無視する
              // （新しい局のポーリングを誤って止めないため）
              if (icecastPlayer !== player) return
              if (metadata?.StreamTitle) {
                metadataArrived = true
                this.nowPlaying = metadata.StreamTitle
                // メタデータ経路が生きていると分かったのでフォールバックは不要
                this.stopMetadataPolling()
                this.syncMediaSession()
              }
            }
          })
          icecastPlayer = player
          player.audioElement.muted = true
          player.play().catch((e: any) => {
            console.warn('IcecastMetadataPlayer failed:', e)
            // フォールバック: Rust経由で定期的に曲名を取得して更新
            if (icecastPlayer === player) this.startMetadataPolling(station.url_resolved)
          })
          // play() が成功したままメタデータが届かないケース（CORS遮断など）の見張り
          setTimeout(() => {
            if (
              icecastPlayer === player &&
              this.isPlaying &&
              !metadataArrived &&
              metadataTimer === null
            ) {
              console.info('[icy] no metadata within watchdog, starting fallback polling')
              this.startMetadataPolling(station.url_resolved)
            }
          }, METADATA_WATCHDOG_MS)
        } catch (e) {
          console.warn('IcecastMetadataPlayer import failed:', e)
          this.startMetadataPolling(station.url_resolved)
        }

        this.isPlaying = true
        this.startStallWatchdog()
        this.syncMediaSession()

        // ロック画面/コントロールセンターの再生・一時停止ボタンをアプリに接続
        if ('mediaSession' in navigator) {
          navigator.mediaSession.setActionHandler('play', () => {
            if (this.currentStation) this.play(this.currentStation)
          })
          navigator.mediaSession.setActionHandler('pause', () => this.pause())
        }
      } finally {
        playsInFlight--
      }
    },

    pause() {
      this.isPlaying = false
      this.setStreamStatus('idle')
      this.cancelReconnect()
      this.stopStallWatchdog()
      this.cancelStandby()
      // pause() だけでは接続が残り、停止中も受信データが溜まり続ける
      if (nativeAudio) releaseStream(nativeAudio)
      if (icecastPlayer) icecastPlayer.stop()
      this.stopMetadataPolling()
      this.syncMediaSession()
    },

    // OS(ロック画面/コントロールセンター)のNow Playing表示を更新する。
    // WKWebView(iOS 15+)/macOSとも Media Session API 経由で橋渡しされる。
    syncMediaSession() {
      if (!('mediaSession' in navigator) || !this.currentStation) return
      navigator.mediaSession.metadata = new MediaMetadata({
        title: this.nowPlaying || this.currentStation.name,
        artist: this.nowPlaying ? this.currentStation.name : '',
        artwork: this.currentStation.favicon ? [{ src: this.currentStation.favicon }] : [],
      })
      navigator.mediaSession.playbackState = this.isPlaying ? 'playing' : 'paused'
    },

    // フォールバック経路で曲名を一定間隔ポーリングして更新する。
    // 既存タイマーは必ず止めてから張り直すので二重起動・混線しない。
    startMetadataPolling(url: string) {
      this.stopMetadataPolling()
      console.info('[icy] fallback polling started:', url)
      const update = async () => {
        const title = await fetchIcyMetadata(url)
        console.debug('[icy] polled title:', JSON.stringify(title))
        if (title) {
          this.nowPlaying = title
          this.syncMediaSession()
        }
      }
      update() // まず即時に1回取得
      metadataTimer = setInterval(update, METADATA_POLL_MS)
    },

    stopMetadataPolling() {
      if (metadataTimer !== null) {
        clearInterval(metadataTimer)
        metadataTimer = null
      }
    },

    // ---- 再生断ウォッチドッグ & 自動再接続 ----

    attachWatchdog() {
      if (watchdogAttached || !nativeAudio) return
      watchdogAttached = true
      for (const el of audioElements) this.attachStreamListeners(el)
      // サスペンド復帰(ウィンドウ再表示)を保険のトリガーにする。凍結中に
      // タイマーまで失われていた場合はユーザー操作由来のこのイベントが最後の砦
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') this.kickReconnectIfStalled()
      })
    },

    // 待機側の要素で起きたことは、再生中のストリームの状態に影響させない
    attachStreamListeners(el: HTMLAudioElement) {
      el.addEventListener('timeupdate', () => {
        if (el === nativeAudio) this.onStreamProgress()
      })
      // 'playing' は接続成立直後にデータが進まなくても発火しうるため、
      // 復旧判定には使わずストール判定の猶予を延ばすだけにする
      // （試行回数がリセットされ続けて give-up に到達しなくなるのを防ぐ）
      el.addEventListener('playing', () => {
        if (el === nativeAudio) lastProgressAt = Date.now()
      })
      el.addEventListener('error', () => {
        if (el !== nativeAudio) return
        this.lastErrorCode = el.error?.code ?? null
        this.onStreamBroken('error')
      })
      el.addEventListener('ended', () => {
        if (el === nativeAudio) this.onStreamBroken('ended')
      })
    },

    // streamStatus の一元更新点。'reconnecting' の間だけ無音キープアライブを
    // 鳴らし、非表示ウィンドウでもページがサスペンドされないようにする
    setStreamStatus(status: StreamStatus) {
      this.streamStatus = status
      if (status === 'reconnecting') startKeepAlive()
      else stopKeepAlive()
    },

    // サスペンド復帰時の保険: 'reconnecting' のまま全タイマーが止まっていたら
    // （凍結の後遺症や play() 中断で起きうる）即時に再接続を張り直す。
    // stallTimer が生きていれば状態機械は自走できるのでそちらに任せる
    kickReconnectIfStalled() {
      if (this.streamStatus !== 'reconnecting' || !this.isPlaying || !this.currentStation) return
      if (reconnectTimer !== null || stallTimer !== null || playsInFlight > 0) return
      console.warn('[reconnect] state machine stalled, kicking on resume')
      this.play(this.currentStation, { reconnect: true })
    },

    onStreamProgress() {
      if (!nativeAudio) return
      // src再代入による位置リセットでも timeupdate は発火しうるため、
      // イベントの発生ではなく「再生位置が実際に前進した」ことを
      // 音声データが流れている根拠とする（偽の復旧判定で試行回数が
      // リセットされ続け give-up に到達しなくなるのを防ぐ）
      const t = nativeAudio.currentTime
      const advanced = t > lastMediaTime && t > 0
      lastMediaTime = t
      if (!advanced) return

      lastProgressAt = Date.now()
      // 実前進＝音声データが流れている確定シグナル。静的に再生不可扱いの
      // コーデックでも実際に鳴った環境では「非対応」バッジを解除する
      if (this.currentStation) markStationPlayable(this.currentStation)
      if (this.streamStatus === 'reconnecting') {
        console.info('[reconnect] stream recovered')
        this.setStreamStatus('playing')
        reconnectAttempt = 0
        // バックオフ待機中に自然復旧した場合、予約済みの再接続が
        // 健全な再生を張り直してしまわないよう破棄する
        this.cancelReconnect()
      }
    },

    onStreamBroken(reason: string) {
      // 手動停止中・諦め済み・再接続待機中は何もしない
      if (!this.isPlaying || this.streamStatus === 'error') return
      if (reconnectTimer !== null) return
      console.warn(`[reconnect] stream broken (${reason})`)
      // 待機側がもう鳴っていれば、無音の再接続を挟まずにそのまま引き継ぐ
      // （新しい接続が来ると古い接続を切る局では、待機の開始自体が切断の原因になる）
      if (isStandbyFlowing(Date.now(), STALL_CHECK_MS * 2)) this.swapToStandby()
      else this.scheduleReconnect()
    },

    scheduleReconnect() {
      if (!this.currentStation) return
      this.cancelStandby()
      if (reconnectAttempt >= RECONNECT_DELAYS_MS.length) {
        console.warn('[reconnect] giving up after max attempts')
        // pause() が streamStatus を 'idle' に戻すため、'error' は後から設定する
        this.pause()
        this.setStreamStatus('error')
        return
      }
      const delay = RECONNECT_DELAYS_MS[reconnectAttempt]
      reconnectAttempt++
      this.setStreamStatus('reconnecting')
      console.info(`[reconnect] attempt ${reconnectAttempt}/${RECONNECT_DELAYS_MS.length} in ${delay}ms`)
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null
        if (!this.isPlaying || !this.currentStation) return
        this.play(this.currentStation, { reconnect: true })
      }, delay)
    },

    cancelReconnect() {
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer)
        reconnectTimer = null
      }
    },

    startStallWatchdog() {
      this.stopStallWatchdog()
      lastProgressAt = Date.now()
      stallTimer = setInterval(() => {
        if (!this.isPlaying || reconnectTimer !== null) return
        if (Date.now() - lastProgressAt > STALL_TIMEOUT_MS) {
          this.onStreamBroken('stall')
          return
        }
        this.checkStreamRefresh()
      }, STALL_CHECK_MS)
    },

    stopStallWatchdog() {
      if (stallTimer !== null) {
        clearInterval(stallTimer)
        stallTimer = null
      }
    },

    // ---- 接続の張り直し ----

    // ストール監視と同じタイマーから呼ばれる。タイマーを増やさず経過時刻で判定するので、
    // 非表示ウィンドウでタイマーが間引かれても、次に動いた時点で正しく進む
    checkStreamRefresh() {
      if (this.streamStatus !== 'playing') return
      const now = Date.now()
      if (!standby) {
        if (now >= refreshDueAt) this.startStandby()
        return
      }
      // 止まりかけた接続へ切り替えないよう、今回の確認でも前進していることを条件にする
      const flowing = isStandbyFlowing(now, 0)
      if (now - standby.lastProgressAt > STALL_TIMEOUT_MS) {
        // いまの再生は生きているので、そのまま続けて次の機会に回す。同時接続を制限する局では
        // 毎回ここに来てメモリは増え続けるが、鳴っている再生を切ってまで張り直さない
        console.warn('[refresh] standby stream did not play, keeping current stream')
        this.cancelStandby()
        refreshDueAt = now + REFRESH_RETRY_MS
      } else if (flowing && now - standby.firstProgressAt! >= REFRESH_SETTLE_MS) {
        this.swapToStandby()
      }
    },

    startStandby() {
      const el = audioElements.find(a => a !== nativeAudio)
      if (!el || !this.currentStation) return
      console.info('[refresh] starting standby stream')
      const now = Date.now()
      standby = { el, startedAt: now, firstProgressAt: null, lastProgressAt: now, lastTime: 0 }
      // iOSはvolumeの書き込みを無視するため、二重に鳴らさないよう muted で黙らせる
      el.muted = true
      el.volume = this.volume
      el.src = this.currentStation.url_resolved
      el.load()
      el.play().catch(e => console.warn('[refresh] standby playback error:', e))
    },

    swapToStandby() {
      if (!standby || !nativeAudio) return
      const old = nativeAudio
      nativeAudio = standby.el
      // 再生位置の基準を新しい要素に合わせる（古い値のままだとストールと誤判定する）
      lastMediaTime = -1
      lastProgressAt = Date.now()
      refreshDueAt = standby.startedAt + REFRESH_INTERVAL_MS
      standby = null
      nativeAudio.muted = false
      releaseStream(old)
      this.syncMediaSession()
      console.info('[refresh] switched to the new stream')
    },

    cancelStandby() {
      if (!standby) return
      const { el } = standby
      standby = null
      releaseStream(el)
    },

    togglePlay(station: Station) {
      if (this.currentStation?.stationuuid === station.stationuuid) {
        if (this.isPlaying) this.pause()
        else this.play(station)
      } else {
        this.play(station)
      }
    },

    setVolume(vol: number) {
      this.volume = vol
      for (const el of audioElements) el.volume = vol
    }
  }
})
