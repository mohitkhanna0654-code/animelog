/* Shown instantly on every page change while the next page loads. */
export default function Loading() {
  return (
    <div className="wrap skel" aria-busy="true" aria-label="Loading">
      <div className="sk sk-title" style={{ width: "45%", marginTop: 10 }} />
      <div className="skel-grid">
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="sk sk-poster" />)}
      </div>
    </div>
  );
}
