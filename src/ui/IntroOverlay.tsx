export function IntroOverlay({ ready, onStart }: { ready: boolean; onStart: () => void }) {
  return (
    <div className="intro-overlay">
      <div className="intro-card">
        <span className="intro-flake">✦</span>
        <p className="eyebrow">Welcome to</p>
        <h1>Snowfolk Village</h1>
        <p className="intro-lead">A pocket-sized winter adventure about finding treasures and building friends.</p>
        <div className="intro-steps">
          <span><b>1</b> Explore</span><i>→</i><span><b>2</b> Collect</span><i>→</i><span><b>3</b> Create</span>
        </div>
        <button className="primary-button intro-start" onClick={onStart} disabled={!ready}>
          {ready ? <>Pull on your mittens <span>→</span></> : "Sweeping the paths…"}
        </button>
        <small>Walk over a treasure to pick it up &nbsp;·&nbsp; Tap one to go and fetch it</small>
      </div>
    </div>
  );
}
