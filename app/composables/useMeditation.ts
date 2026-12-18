export function useMeditation(
  mode: (typeof meditations)[number],
  minutes: number,
  bell: boolean,
) {
  const { save, remove } = usePracticeRecords();
  const total = minutes * 60;
  const elapsed = ref(0);
  const state = ref<"playing" | "paused" | "ending" | "done">("playing");
  const cue = computed(
    () =>
      mode.cues[
        Math.min(
          mode.cues.length - 1,
          Math.floor((elapsed.value * mode.cues.length) / total),
        )
      ],
  );
  let timer: ReturnType<typeof setInterval> | undefined;
  let audio: AudioContext | undefined;
  const muted = ref(!bell);
  const startedAt = Date.now();
  let since = performance.now();
  let previous = 0;
  function chime() {
    if (muted.value) return;
    try {
      audio ??= new AudioContext();
      void audio.resume().catch(() => {
        muted.value = true;
      });
      const osc = audio.createOscillator(),
        volume = audio.createGain();
      const now = audio.currentTime;
      osc.frequency.value = 523.25;
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(0.08, now + 0.04);
      volume.gain.exponentialRampToValueAtTime(0.0001, now + 2);
      osc.connect(volume).connect(audio.destination);
      osc.start();
      osc.stop(now + 2);
    } catch {
      muted.value = true;
    }
  }
  // 暫停時就先存，之後繼續會更新同一筆；App 在背景被系統關掉也不會漏記
  function record() {
    if (elapsed.value > 0)
      save({
        type: "meditation",
        startedAt,
        seconds: elapsed.value,
        techniqueId: mode.id,
      });
  }
  function finish(keep: boolean) {
    if (state.value === "done") return;
    clearInterval(timer);
    state.value = "done";
    if (keep) record();
    else remove("meditation", startedAt);
  }
  function tick() {
    if (state.value !== "playing") return;
    elapsed.value = Math.min(
      total,
      Math.floor((previous + performance.now() - since) / 1000),
    );
    if (elapsed.value === total) {
      finish(true);
      chime();
    }
  }
  function pause() {
    if (state.value !== "playing") return;
    tick();
    if (state.value !== "playing") return;
    previous += performance.now() - since;
    clearInterval(timer);
    state.value = "paused";
    record();
  }
  function resume() {
    if (state.value !== "paused" || document.hidden) return;
    since = performance.now();
    state.value = "playing";
    timer = setInterval(tick, 200);
  }
  function askEnd() {
    pause();
    if (state.value === "paused") state.value = "ending";
  }
  function hide() {
    if (document.hidden) pause();
  }
  onMounted(() => {
    chime();
    timer = setInterval(tick, 200);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", pause);
    hide();
  });
  onBeforeUnmount(() => {
    document.removeEventListener("visibilitychange", hide);
    window.removeEventListener("pagehide", pause);
    pause();
    finish(true);
    void audio?.close().catch(() => {});
  });
  useKeepAwake(() => state.value === "playing");
  return {
    state,
    total,
    elapsed,
    cue,
    muted,
    pause,
    resume,
    finish,
    askEnd,
    chime,
  };
}
