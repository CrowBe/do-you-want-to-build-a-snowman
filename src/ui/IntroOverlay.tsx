export function IntroOverlay({ onStart }: { onStart: () => void }) {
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
        <button className="primary-button intro-start" onClick={onStart}>Pull on your mittens <span>→</span></button>
        <small>WASD to move &nbsp;·&nbsp; Drag or swipe to look around &nbsp;·&nbsp; E to interact</small>
      </div>
    </div>
  );
}
