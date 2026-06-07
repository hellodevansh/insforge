import type { ExamplePrompt } from "@/lib/example-prompts";

type Props = {
  prompt: string;
  busy: boolean;
  examples: ExamplePrompt[];
  onPrompt: (value: string) => void;
  onBegin: () => void;
};

export function LandingView({ prompt, busy, examples, onPrompt, onBegin }: Props) {
  return (
    <div className="landing-view">
      <div className="landing-copy">
        <p className="landing-eyebrow flow-in">
          <span className="landing-eyebrow-dot" />
          No template · no signup · yours in seconds
        </p>
        <h1 className="landing-title flow-in delay-1">
          Turn the thing your group
          <span className="landing-title-accent"> always argues about</span>
          {" "}into an app.
        </h1>
        <p className="landing-lede flow-in delay-2">
          House rules, dinner rotation, chore wheels — describe the ritual. Summon asks what it needs to know, then builds something your people will actually open.
        </p>
      </div>

      <div className="landing-compose flow-in delay-3">
        <label className="landing-label" htmlFor="summon-prompt">What should exist?</label>
        <div className="landing-input-wrap">
          <textarea
            id="summon-prompt"
            value={prompt}
            onChange={(event) => onPrompt(event.target.value)}
            placeholder="Our friend group of six keeps losing track of who chose dinner…"
            autoFocus
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") onBegin();
            }}
          />
          <button type="button" className="landing-summon" onClick={onBegin} disabled={busy || !prompt.trim()}>
            <span>{busy ? "Starting…" : "Summon it"}</span>
            <b>⌘ ↵</b>
          </button>
        </div>
      </div>

      <div className="landing-examples flow-in delay-4">
        <p className="landing-examples-label">Start with a real group problem</p>
        <div className="landing-example-grid">
          {examples.map((example, index) => (
            <button
              key={example.title}
              type="button"
              className="landing-example"
              style={{ animationDelay: `${180 + index * 60}ms` }}
              onClick={() => onPrompt(example.prompt)}
            >
              <span className="landing-example-emoji">{example.emoji}</span>
              <span className="landing-example-title">{example.title}</span>
              <span className="landing-example-hint">{example.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
