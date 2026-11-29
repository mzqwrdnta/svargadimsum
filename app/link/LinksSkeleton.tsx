import './link.css';

export default function LinksSkeleton() {
  return (
    <div className="lnk has-dock" aria-busy="true" aria-label="Memuat menu Svarga Dimsum">
      <div className="lnk-inner">
        <div className="lnk-brand">
          <div className="lnk-skel lnk-skel-avatar" />
          <div className="lnk-skel lnk-skel-title" />
          <div className="lnk-skel lnk-skel-bio" />
          <div className="lnk-skel lnk-skel-bio is-short" />
        </div>

        <div className="lnk-skel lnk-skel-tabs" />

        <div className="lnk-cats">
          {[68, 76, 84, 96, 72].map((w, idx) => (
            <div key={idx} className="lnk-skel lnk-skel-cat" style={{ width: `${w}px` }} />
          ))}
        </div>

        <div className="lnk-menu">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="lnk-skel-card">
              <div className="lnk-skel lnk-skel-thumb" />
              <div className="lnk-skel lnk-skel-line" />
              <div className="lnk-skel lnk-skel-line is-sm" />
              <div className="lnk-skel lnk-skel-price" />
              <div className="lnk-skel lnk-skel-btn" />
            </div>
          ))}
        </div>
      </div>

      <div className="lnk-cartbar is-visible">
        <div className="lnk-cartbar-inner">
          <div className="lnk-skel lnk-skel-dock-bag" />
          <div className="lnk-skel lnk-skel-dock-btn" />
        </div>
      </div>
    </div>
  );
}
