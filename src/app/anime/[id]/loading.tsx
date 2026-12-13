/* Shown the moment you tap an anime, while its page loads. */
export default function Loading() {
  return (
    <div className="wrap skel" aria-busy="true" aria-label="Loading anime">
      <div className="skel-head">
        <div className="sk sk-poster" />
        <div className="skel-info">
          <div className="sk sk-title" />
          <div className="sk sk-line" style={{ width: "55%" }} />
          <div className="sk sk-line" style={{ width: "90%" }} />
          <div className="sk sk-line" style={{ width: "80%" }} />
          <div className="sk sk-line" style={{ width: "65%" }} />
        </div>
      </div>
    </div>
  );
}
