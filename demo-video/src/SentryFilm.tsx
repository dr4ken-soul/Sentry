import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import sample from './assets/sample-result.json';

const C = {
  canvas: '#F4F6F8',
  surface: '#FFFFFF',
  ink: '#14202B',
  muted: '#4B5A68',
  border: '#D4DDE5',
  blue: '#315BEA',
  red: '#B42318',
  green: '#166534',
  amber: '#8A5200',
  black: '#101820',
  blackSurface: '#16212B',
  blackBorder: '#314252',
};

const FONT = '"IBM Plex Sans", Arial, sans-serif';
const MONO = '"IBM Plex Mono", monospace';

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const reveal = (frame: number, start: number, duration = 18) =>
  easeOut((frame - start) / duration);

const fontFaces = `
@font-face{font-family:'IBM Plex Sans';src:url('${staticFile(
  'fonts/IBMPlexSans-SemiBold.ttf',
)}') format('truetype');font-weight:600;}
@font-face{font-family:'IBM Plex Sans';src:url('${staticFile(
  'fonts/IBMPlexSans-Bold.ttf',
)}') format('truetype');font-weight:700;}
@font-face{font-family:'IBM Plex Mono';src:url('${staticFile(
  'fonts/IBMPlexMono-Regular.ttf',
)}') format('truetype');font-weight:400;}
@font-face{font-family:'IBM Plex Mono';src:url('${staticFile(
  'fonts/IBMPlexMono-SemiBold.ttf',
)}') format('truetype');font-weight:600;}
`;

const Reveal: React.FC<{
  children: React.ReactNode;
  start: number;
  duration?: number;
  from?: 'up' | 'left' | 'none';
}> = ({ children, start, duration = 18, from = 'up' }) => {
  const frame = useCurrentFrame();
  const p = reveal(frame, start, duration);
  const transform =
    from === 'up'
      ? `translateY(${(1 - p) * 18}px)`
      : from === 'left'
        ? `translateX(${(1 - p) * 28}px)`
        : 'none';
  return (
    <div style={{ opacity: p, transform }}>
      {children}
    </div>
  );
};

const Grid: React.FC = () => (
  <AbsoluteFill
    style={{
      opacity: 0.22,
      backgroundImage:
        'linear-gradient(rgba(49,91,234,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(49,91,234,.08) 1px,transparent 1px)',
      backgroundSize: '96px 96px',
      maskImage:
        'linear-gradient(to bottom,transparent 0%,black 25%,black 78%,transparent 100%)',
    }}
  />
);

const Grain: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none',
      opacity: 0.055,
      backgroundImage: `url(${staticFile('grain.png')})`,
      backgroundRepeat: 'repeat',
      backgroundSize: '180px 180px',
    }}
  />
);

const Shot: React.FC<{
  dark?: boolean;
  children: React.ReactNode;
}> = ({ dark = false, children }) => (
  <AbsoluteFill
    style={{
      background: dark ? C.black : C.canvas,
      color: dark ? '#F4F6F8' : C.ink,
      fontFamily: FONT,
      overflow: 'hidden',
    }}
  >
    <style>{fontFaces}</style>
    {!dark && <Grid />}
    <Grain />
    {children}
  </AbsoluteFill>
);

const StageHeader: React.FC<{
  active: 0 | 1 | 2 | 3;
  previous?: 0 | 1 | 2 | 3;
  dark?: boolean;
}> = ({ active, previous, dark = false }) => {
  const frame = useCurrentFrame();
  const labels = ['INTENT', 'EVIDENCE', 'POLICY', 'VERDICT'];
  const segment =
    previous === undefined ? 1 : reveal(frame, 0, 24);
  return (
    <div
      style={{
        position: 'absolute',
        left: 84,
        right: 84,
        top: 50,
        display: 'grid',
        gridTemplateColumns: 'repeat(4,1fr)',
        gap: 10,
        fontFamily: MONO,
        fontSize: 18,
        letterSpacing: '.12em',
        color: dark ? '#8FA3B4' : C.muted,
      }}
    >
      {labels.map((label, index) => (
        <div
          key={label}
          style={{
            paddingTop: 13,
            borderTop: `3px solid ${
              index <= active ? (dark ? '#E06A5D' : C.blue) : C.border
            }`,
            color:
              index === active
                ? dark
                  ? '#F4F6F8'
                  : C.ink
                : dark
                  ? '#647685'
                  : '#8B98A4',
            fontWeight: index === active ? 600 : 400,
          }}
        >
          {String(index + 1).padStart(2, '0')} · {label}
        </div>
      ))}
      {previous !== undefined && previous !== active && (
        <div
          style={{
            position: 'absolute',
            left: `${previous * 25}%`,
            top: 47,
            width: `${Math.abs(active - previous) * 25}%`,
            height: 3,
            background: dark ? '#E06A5D' : C.blue,
            transform: `scaleX(${segment})`,
            transformOrigin: 'left',
          }}
        />
      )}
    </div>
  );
};

const Caption: React.FC<{ text: string; dark?: boolean }> = ({
  text,
  dark = false,
}) => (
  <div
    style={{
      position: 'absolute',
      left: 84,
      bottom: 62,
      background: dark ? 'rgba(244,246,248,.94)' : 'rgba(16,24,32,.90)',
      color: dark ? C.ink : '#F4F6F8',
      fontFamily: MONO,
      fontSize: 24,
      letterSpacing: '.045em',
      padding: '13px 18px',
      borderRadius: 5,
      border: dark ? '1px solid #D4DDE5' : '1px solid rgba(255,255,255,.16)',
    }}
  >
    {text}
  </div>
);

const Eyebrow: React.FC<{
  children: React.ReactNode;
  dark?: boolean;
}> = ({ children, dark = false }) => (
  <div
    style={{
      fontFamily: MONO,
      fontSize: 22,
      letterSpacing: '.13em',
      color: dark ? '#8FA3B4' : C.blue,
    }}
  >
    {children}
  </div>
);

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Shot dark>
      <StageHeader active={0} dark />
      <Reveal start={6}>
        <div style={{ position: 'absolute', left: 84, top: 172, width: 1040 }}>
          <Eyebrow dark>SOURCE-BACKED ADVISORY REVIEW</Eyebrow>
          <h1
            style={{
              fontSize: 112,
              lineHeight: 0.98,
              letterSpacing: '-.052em',
              margin: '22px 0 0',
              fontWeight: 700,
            }}
          >
            An advisory is
            <br />
            <span style={{ color: '#E06A5D' }}>not authorisation.</span>
          </h1>
        </div>
      </Reveal>
      <Reveal start={14} from="left">
        <div
          style={{
            position: 'absolute',
            right: 84,
            top: 218,
            width: 760,
            height: 565,
            overflow: 'hidden',
            border: `1px solid ${C.blackBorder}`,
            borderRadius: 8,
            boxShadow: '0 34px 90px rgba(0,0,0,.34)',
          }}
        >
          <Img
            src={staticFile('captures/clean/01-landing.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '74% 35%',
              transform: `scale(${1.025 + reveal(frame, 14, 40) * 0.025})`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(90deg,rgba(16,24,32,.72) 0%,rgba(16,24,32,.10) 48%,transparent 80%)',
            }}
          />
        </div>
      </Reveal>
      <Caption text="Advisory ≠ authorisation" dark />
    </Shot>
  );
};

const Tension: React.FC = () => {
  const frame = useCurrentFrame();
  const stages = [
    ['INTENT', 'BTC/USD'],
    ['EVIDENCE', 'what the agent saw'],
    ['POLICY', 'what the agent missed'],
    ['VERDICT', 'not yet reached'],
  ];
  return (
    <Shot dark>
      <StageHeader active={0} previous={0} dark />
      <Reveal start={4}>
        <div style={{ position: 'absolute', left: 84, top: 162, width: 1060 }}>
          <Eyebrow dark>BEFORE ACTION</Eyebrow>
          <h2
            style={{
              fontSize: 88,
              lineHeight: 1.02,
              letterSpacing: '-.042em',
              margin: '20px 0 0',
              fontWeight: 700,
            }}
          >
            See what it saw.
            <br />
            <span style={{ color: '#E06A5D' }}>And what it missed.</span>
          </h2>
        </div>
      </Reveal>
      <div style={{ position: 'absolute', left: 84, top: 500, width: 1710 }}>
        {stages.map(([label, value], index) => (
          <Reveal key={label} start={20 + index * 14} from="left">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '270px 1fr',
                alignItems: 'center',
                minHeight: 82,
                borderTop: `1px solid ${C.blackBorder}`,
                fontFamily: MONO,
                fontSize: 23,
                color: index < 2 ? '#F4F6F8' : '#728493',
              }}
            >
              <span style={{ color: index < 2 ? '#E06A5D' : '#647685' }}>
                {String(index + 1).padStart(2, '0')} · {label}
              </span>
              <span>{value}</span>
            </div>
          </Reveal>
        ))}
      </div>
      <Caption text="The review comes first" dark />
      <div
        style={{
          position: 'absolute',
          left: 84,
          top: 470,
          width: reveal(frame, 16, 45) * 1710,
          height: 3,
          background: '#E06A5D',
        }}
      />
    </Shot>
  );
};

const Intent: React.FC = () => {
  const frame = useCurrentFrame();
  const rows = [
    ['SYMBOL', 'BTC/USD'],
    ['SIDE', '1 · BUY'],
    ['ORDER QTY', '0.5 BTC'],
    ['LIMIT PRICE', '60000 USD'],
    ['ORDER TYPE', '2 · LIMIT'],
    ['TIME IN FORCE', '0 · DAY'],
    ['SCHEMA', 'FIX.Latest:NewOrderSingle@JSONv1'],
  ];
  return (
    <Shot>
      <StageHeader active={0} previous={0} />
      <Reveal start={4}>
        <div style={{ position: 'absolute', left: 84, top: 148, width: 650 }}>
          <Eyebrow>01 · ASSESSMENT INPUT</Eyebrow>
          <h2
            style={{
              fontSize: 78,
              lineHeight: 1.02,
              letterSpacing: '-.042em',
              margin: '20px 0',
            }}
          >
            The exact trade
            <br />
            proposal.
          </h2>
          <p
            style={{
              fontSize: 31,
              color: C.muted,
              maxWidth: 560,
              lineHeight: 1.42,
            }}
          >
            An inert FIX Latest NewOrderSingle message, validated before policy
            evaluation.
          </p>
        </div>
      </Reveal>
      <div
        style={{
          position: 'absolute',
          left: 820,
          top: 132,
          width: 980,
          background: C.surface,
          border: `1px solid ${C.border}`,
          borderRadius: 6,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '15px 26px',
            background: C.ink,
            color: '#F4F6F8',
            fontFamily: MONO,
            fontSize: 19,
            letterSpacing: '.1em',
          }}
        >
          SERVER-RECEIVED INTENT · EXACT VALUES
        </div>
        {rows.map((row, index) => (
          <Reveal key={row[0]} start={12 + index * 7}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '225px 1fr',
                padding: '20px 26px',
                borderBottom:
                  index < rows.length - 1 ? `1px solid ${C.border}` : 'none',
                fontFamily: MONO,
                fontSize: 23,
              }}
            >
              <span style={{ color: C.muted }}>{row[0]}</span>
              <span style={{ fontWeight: 600 }}>{row[1]}</span>
            </div>
          </Reveal>
        ))}
      </div>
      <Caption text="Exact, inert intent" />
      <div
        style={{
          position: 'absolute',
          left: 84,
          top: 930,
          width: 1716,
          height: 3,
          background: C.blue,
          transform: `scaleX(${reveal(frame, 62, 48)})`,
          transformOrigin: 'left',
        }}
      />
    </Shot>
  );
};

const Evidence: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Shot>
      <StageHeader active={1} previous={0} />
      <Reveal start={4}>
        <div style={{ position: 'absolute', left: 84, top: 148, width: 620 }}>
          <Eyebrow>02 · GENUINE PRODUCT EVIDENCE</Eyebrow>
          <h2
            style={{
              fontSize: 82,
              lineHeight: 1.02,
              letterSpacing: '-.042em',
              margin: '20px 0',
            }}
          >
            See what it saw.
          </h2>
          <p
            style={{
              fontSize: 31,
              color: C.muted,
              lineHeight: 1.42,
            }}
          >
            Source identity, timestamp and freshness stay attached to the
            decision.
          </p>
        </div>
      </Reveal>
      <Reveal start={15} from="left">
        <div
          style={{
            position: 'absolute',
            right: 84,
            top: 145,
            width: 980,
            height: 640,
            overflow: 'hidden',
            border: `1px solid ${C.border}`,
            borderRadius: 8,
            background: C.surface,
          }}
        >
          <Img
            src={staticFile('captures/clean/02-sample-result.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '74% 33%',
              transform: `scale(${1.015 + reveal(frame, 15, 50) * 0.025})`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderTop: '4px solid #315BEA',
              boxShadow: 'inset 0 0 0 1px rgba(20,32,43,.08)',
            }}
          />
        </div>
      </Reveal>
      <Reveal start={54}>
        <div
          style={{
            position: 'absolute',
            left: 84,
            bottom: 132,
            width: 610,
            padding: 22,
            borderLeft: `4px solid ${C.blue}`,
            background: '#EAF0F4',
            fontFamily: MONO,
            fontSize: 21,
            lineHeight: 1.5,
          }}
        >
          SAMPLE DATA
          <br />
          Synthetic Sentry fixture · source time 2026-12-13 12:00 UTC
        </div>
      </Reveal>
      <Reveal start={76}>
        <div
          style={{
            position: 'absolute',
            left: 720,
            bottom: 132,
            width: 1344,
            padding: 22,
            borderLeft: `4px solid ${C.amber}`,
            background: '#F8F2E7',
            fontFamily: MONO,
            fontSize: 21,
            lineHeight: 1.5,
          }}
        >
          LIVE CENTAUR — SEPARATE SERVER PATH · UNAVAILABLE IN THIS CAPTURE
          <br />
          Sample evidence is never presented as live.
        </div>
      </Reveal>
      <Caption text="Evidence, labelled and fresh" />
    </Shot>
  );
};

const Verdict: React.FC = () => {
  const frame = useCurrentFrame();
  const checks = sample.checks.map((check: {
    checkId: string;
    outcome: string;
    reason: string;
  }) => [check.checkId, check.outcome, check.reason] as const);
  const tableIn = reveal(frame, 8, 18);
  const verdictIn = reveal(frame, 84, 12);
  const verdictScale = interpolate(verdictIn, [0, 1], [0.96, 1]);
  const outcomeColor = (outcome: string) =>
    outcome === 'pass'
      ? C.green
      : outcome === 'fail'
        ? C.red
        : outcome === 'unknown'
          ? C.amber
          : C.muted;
  return (
    <Shot>
      <StageHeader active={3} previous={1} />
      <Reveal start={4}>
        <div style={{ position: 'absolute', left: 84, top: 148, width: 610 }}>
          <Eyebrow>03 · POLICY + VERDICT</Eyebrow>
          <h2
            style={{
              fontSize: 70,
              lineHeight: 1.02,
              letterSpacing: '-.038em',
              margin: '20px 0',
            }}
          >
            A reason for
            <br />
            every decision.
          </h2>
          <p style={{ fontSize: 29, color: C.muted, lineHeight: 1.42 }}>
            Seven ordered checks. One deterministic outcome.
          </p>
        </div>
      </Reveal>
      <div
        style={{
          position: 'absolute',
          left: 740,
          top: 138,
          width: 1080,
          background: C.surface,
          border: `1px solid ${C.border}`,
          borderRadius: 6,
          overflow: 'hidden',
          transform: `translateY(${(1 - tableIn) * 12}px)`,
          opacity: tableIn,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '320px 205px 1fr',
            padding: '15px 22px',
            fontFamily: MONO,
            fontSize: 19,
            color: C.muted,
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          <span>RULE</span>
          <span>OUTCOME</span>
          <span>REASON</span>
        </div>
        {checks.map((check, index) => (
          <Reveal key={check[0]} start={14 + index * 8}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '320px 205px 1fr',
                padding: '14px 22px',
                borderBottom:
                  index < checks.length - 1 ? `1px solid ${C.border}` : 'none',
                fontSize: 18,
                fontFamily: MONO,
                alignItems: 'center',
              }}
            >
              <span style={{ fontWeight: 600 }}>{check[0]}</span>
              <span
                style={{
                  color: outcomeColor(check[1]),
                  fontWeight: 600,
                  fontSize: 16,
                  letterSpacing: '.025em',
                }}
              >
                {check[1] === 'not_applicable' ? 'NOT APPLICABLE' : check[1].toUpperCase()}
              </span>
              <span style={{ fontFamily: FONT, color: C.muted }}>
                {check[2]}
              </span>
            </div>
          </Reveal>
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 84,
          top: 560,
          opacity: verdictIn,
          transform: `scale(${verdictScale})`,
          transformOrigin: 'left center',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 17,
          border: `2px solid ${C.green}`,
          color: C.green,
          padding: '17px 24px',
          fontFamily: MONO,
          fontSize: 42,
          fontWeight: 700,
          background: '#F7FBF8',
        }}
      >
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            border: `4px solid ${C.green}`,
          }}
        />
        ALLOW
      </div>
      <div
        style={{
          position: 'absolute',
          left: 84,
          top: 700,
          width: 570,
          fontSize: 27,
          lineHeight: 1.45,
          color: C.muted,
          opacity: verdictIn,
        }}
      >
        Every enabled check passed. The calling agent or operator still decides
        whether to act.
      </div>
      <Caption text="Deterministic: ALLOW / HOLD / BLOCK" />
    </Shot>
  );
};

const Trust: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Shot dark>
      <StageHeader active={3} previous={3} dark />
      <Reveal start={4}>
        <div style={{ position: 'absolute', left: 84, top: 142, width: 660 }}>
          <Eyebrow dark>OWNED · REVIEWABLE · ADVISORY</Eyebrow>
          <h2
            style={{
              fontSize: 73,
              lineHeight: 1.02,
              letterSpacing: '-.035em',
              margin: '20px 0',
            }}
          >
            Saved to your
            <br />
            account.
            <br />
            <span style={{ color: '#E06A5D' }}>Never executed by Sentry.</span>
          </h2>
        </div>
      </Reveal>
      <Reveal start={18} from="left">
        <div
          style={{
            position: 'absolute',
            right: 84,
            top: 142,
            width: 890,
            height: 610,
            overflow: 'hidden',
            border: `1px solid ${C.blackBorder}`,
            borderRadius: 8,
            background: C.blackSurface,
          }}
        >
          <Img
            src={staticFile('captures/clean/05-integrate.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '68% 20%',
              transform: `scale(${1.02 + reveal(frame, 18, 45) * 0.025})`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              padding: '14px 18px',
              background: 'rgba(16,24,32,.92)',
              color: '#F4F6F8',
              fontFamily: MONO,
              fontSize: 20,
              letterSpacing: '.08em',
            }}
          >
            PROTOCOL BENCH · GENUINE UI
          </div>
        </div>
      </Reveal>
      <Reveal start={38} from="left">
        <div
          style={{
            position: 'absolute',
            right: 84,
            top: 770,
            width: 890,
            height: 130,
            overflow: 'hidden',
            border: `1px solid ${C.blackBorder}`,
            borderRadius: 6,
            background: C.blackSurface,
          }}
        >
          <Img
            src={staticFile('captures/clean/06-runs.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '20% 14%',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              padding: '10px 14px',
              background: 'rgba(16,24,32,.92)',
              color: '#F4F6F8',
              fontFamily: MONO,
              fontSize: 17,
            }}
          >
            RUN LEDGER · GENUINE UI
          </div>
        </div>
      </Reveal>
      <Reveal start={58}>
        <div
          style={{
            position: 'absolute',
            left: 84,
            bottom: 132,
            width: 800,
            fontSize: 26,
            lineHeight: 1.42,
            color: '#C6D1DA',
          }}
        >
          Sentry does not place, route or execute orders. It does not hold funds
          or assets. The calling agent or operator independently decides whether
          to act.
        </div>
      </Reveal>
      <Caption text="Advisory boundary, stated" dark />
    </Shot>
  );
};

const End: React.FC = () => {
  const frame = useCurrentFrame();
  const logoIn = reveal(frame, 34, 14);
  return (
    <Shot>
      <Reveal start={4}>
        <div style={{ position: 'absolute', left: 84, top: 230, width: 1240 }}>
          <Eyebrow>SOURCE-BACKED ADVISORY REVIEW</Eyebrow>
          <h1
            style={{
              fontSize: 102,
              lineHeight: 1,
              letterSpacing: '-.045em',
              margin: '24px 0 32px',
            }}
          >
            Review the trade
            <br />
            before your agent does.
          </h1>
        </div>
      </Reveal>
      <Reveal start={18}>
        <div
          style={{
            position: 'absolute',
            left: 84,
            top: 530,
            fontFamily: MONO,
            fontSize: 30,
            color: C.muted,
          }}
        >
          sentry-ten-gold.vercel.app
        </div>
      </Reveal>
      <div
        style={{
          position: 'absolute',
          right: 128,
          top: 260,
          width: 250,
          height: 250,
          opacity: logoIn,
          transform: `scale(${interpolate(logoIn, [0, 1], [0.96, 1])})`,
          transformOrigin: 'center',
        }}
      >
        <Img
          src={staticFile('sentry-logo.png')}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 84,
          bottom: 80,
          width: 1710,
          height: 1,
          background: C.border,
          transform: `scaleX(${reveal(frame, 10, 32)})`,
          transformOrigin: 'left',
        }}
      />
      <Caption text="Sentry · advisory review" />
    </Shot>
  );
};

export const SentryFilm: React.FC = () => (
  <AbsoluteFill style={{ background: C.black }}>
    {/* The final selected voice track is added after the approval gate. */}
    <Sequence from={0} durationInFrames={240}>
      <Hook />
    </Sequence>
    <Sequence from={240} durationInFrames={600}>
      <Tension />
    </Sequence>
    <Sequence from={840} durationInFrames={960}>
      <Intent />
    </Sequence>
    <Sequence from={1800} durationInFrames={1260}>
      <Evidence />
    </Sequence>
    <Sequence from={3060} durationInFrames={1020}>
      <Verdict />
    </Sequence>
    <Sequence from={4080} durationInFrames={600}>
      <Trust />
    </Sequence>
    <Sequence from={4680} durationInFrames={720}>
      <End />
    </Sequence>
  </AbsoluteFill>
);
