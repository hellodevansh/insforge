type Props = {
  mode: "idle" | "summoning" | "live";
  themeName?: string;
  showReset?: boolean;
  onReset?: () => void;
};

export function StudioHeader({ mode, themeName, showReset, onReset }: Props) {
  return (
    <header className="studio-header">
      <div className="studio-brand">
        <span className="studio-mark">S</span>
        <div>
          <strong>Summon</strong>
          <em>describe it · it exists</em>
        </div>
      </div>
      <div className="studio-header-meta">
        {themeName && <span className="studio-theme-chip">{themeName}</span>}
        {showReset && onReset && (
          <button type="button" className="studio-reset" onClick={onReset}>New summon</button>
        )}
        <span className={`studio-status studio-status-${mode}`}>
          <i />
          {mode === "summoning" ? "Summoning" : mode === "live" ? "Live app" : "Ready"}
        </span>
      </div>
    </header>
  );
}
