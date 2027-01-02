// The look: options are till keys, and the price prints on a receipt.
// Light unless the page sets --tapquote-scheme to "dark" or "light dark". The shop's colour is --c.
const DARK = {
  '--panel': ['#f0f2ec', '#171c1b'], '--key': ['#ffffff', '#252d2a'], '--edge': ['#7f8781', '#7d8882'], '--ink': ['#1b211f', '#ecebe2'],
  '--mute': ['#525b56', '#adb5af'], '--rule': ['#b9c0b8', '#454f4a'], '--bad': ['#b3261e', '#ff9f94'], '--ca': ['var(--c)', 'color-mix(in srgb,var(--c) 45%,#fff)'],
  '--body': ['#2a312f', '#0b0e0d'], '--paper': ['#fffef7', '#e9e4d4'],
};
const light = Object.entries(DARK).map(([k, [a]]) => `${k}:${a}`).join(';');
const both = Object.entries(DARK).map(([k, [a, b]]) => `${k}:light-dark(${a},${b})`).join(';');

export default `
:host{display:block;contain:inline-size;color-scheme:light;color-scheme:var(--tapquote-scheme,light);text-align:start}
*{box-sizing:border-box}
[hidden]{display:none!important}
.w{${light};--mono:ui-monospace,"SF Mono",Menlo,Consolas,"Roboto Mono",monospace;container-type:inline-size;color:var(--ink);background:var(--panel);font-size:16px;line-height:1.45;font-weight:400;letter-spacing:normal;text-transform:none;font-style:normal;border:1px solid var(--rule);border-radius:6px}
@supports (color:light-dark(#000,#fff)){.w{${both}}}
button,input,textarea{font:inherit;color:inherit;letter-spacing:inherit}
:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.top{padding:18px 16px 0}
h2,h3,p{margin:0}
h2{font-size:1.6em;line-height:1.15;font-weight:800;letter-spacing:-.02em;overflow-wrap:anywhere}
h3{font:700 .9375em/1.3 var(--mono)}
.intro,.help,.note{color:var(--mute);white-space:pre-line;overflow-wrap:anywhere}
.intro{margin-top:6px}
.help,.note{font-size:.875em}
.langs{display:flex;gap:0;flex-wrap:wrap;margin-bottom:14px}
.langs button{background:none;border:0;border-bottom:3px solid var(--rule);border-radius:0;padding:6px 14px;min-height:40px;cursor:pointer}
.langs button[aria-pressed=true]{border-color:var(--ca);font-weight:700}
form{padding:16px;display:grid;gap:20px;min-width:0}
fieldset,.f{border:0;margin:0;padding:0;min-width:0}
form>*+*{border-top:2px dashed var(--rule);padding-top:18px}
.q{display:block;font-weight:700;padding:0;margin-bottom:8px;overflow-wrap:anywhere}
legend.q{float:left;width:100%}
legend.q+*{clear:both}
.q small{font-weight:400;color:var(--mute);font-size:.875em}
.q+.help{margin:-2px 0 8px}
.opts{display:grid;gap:10px 8px}
.o{display:flex;align-items:center;gap:10px;background:var(--key);border:1px solid var(--edge);border-bottom-width:4px;border-radius:5px;padding:9px 12px;min-height:52px;cursor:pointer}
label.o:hover{border-color:var(--ink)}
.o:has(input:checked){border-color:var(--ca);border-bottom-width:1px;margin-top:3px;box-shadow:inset 0 0 0 1px var(--ca);font-weight:600}
.o input[type=radio],.o input[type=checkbox]{appearance:none;width:20px;height:20px;margin:0;flex:none;border:2px solid var(--edge);border-radius:3px;display:grid;place-items:center;background:var(--key)}
.o input[type=radio]{border-radius:50%}
.o input:checked{border-color:var(--ca)}
.o input:checked::after{content:"";width:12px;height:12px;background:var(--ca);border-radius:50%}
.o input[type=checkbox]:checked::after{border-radius:0;clip-path:polygon(8% 50%,22% 36%,42% 58%,80% 12%,94% 26%,43% 88%)}
@media (forced-colors:active){.o input[type=radio],.o input[type=checkbox]{appearance:auto}.o input:checked::after{content:none}}
.out{cursor:not-allowed;border-style:dashed;border-bottom-width:1px;background:none;color:var(--mute)}
label.out:hover{border-color:var(--edge)}
.out .ph{filter:grayscale(1);opacity:.6}
.ph{width:56px;height:56px;flex:none;border-radius:3px;object-fit:cover;background:var(--panel)}
.o .n{flex:1;min-width:0;overflow-wrap:anywhere}
.o .n small{display:block;color:var(--mute);font-size:.875em;font-weight:400}
.p{color:var(--mute);font:500 .9375em/1.4 var(--mono);text-align:end;font-variant-numeric:tabular-nums;max-width:45%}
.o:has(input:checked) .p{color:inherit}
.in{width:100%;border:1px solid var(--edge);border-radius:5px;padding:10px 12px;min-height:48px;background:var(--key)}
.in::placeholder{color:var(--mute);opacity:1}
textarea.in{min-height:84px;resize:vertical;display:block}
.bad .in,.bad .o{border-color:var(--bad)}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.row label{font-size:.875em;color:var(--mute);flex:1;min-width:90px}
.step{display:inline-flex;align-items:center;gap:4px;flex:none}
.step button{width:44px;height:44px;border:1px solid var(--edge);border-bottom-width:4px;border-radius:5px;background:var(--key);font-size:1.3em;line-height:1;cursor:pointer}
.step button:active:not(:disabled){border-bottom-width:1px;padding-top:3px}
.step button:disabled{opacity:.4;cursor:default}
.step .in{width:84px;text-align:center;padding:8px 4px;min-height:44px;font-family:var(--mono)}
.box .o{flex-wrap:wrap;cursor:default}
.box .o .n{flex:1 1 100px}
.box .step .in{width:48px}
.box .p{max-width:none;display:block;text-align:start}
.prog{font-size:.9375em;margin-top:8px;font-weight:600}
.e{color:var(--bad);font-size:.9375em;margin-top:6px;font-weight:600}
.sum{--mute:#c3cac4;background:var(--body);color:#f4f2e8;padding:0 14px 16px;border-radius:0 0 5px 5px;min-width:0}
.sum :focus-visible,.bar :focus-visible{outline-color:#fff}
.sum h3{display:flex;align-items:center;gap:10px;padding:14px 2px 12px}
.lamp{width:14px;height:14px;flex:none;border-radius:50%;border:3px solid #ffb938;margin-inline-start:auto}
.lamp.on{background:#4fdc8c;border-color:#4fdc8c;box-shadow:0 0 0 3px rgba(79,220,140,.3)}
.slot{height:10px;border-radius:5px;background:#000;box-shadow:inset 0 0 0 1px #59635e;margin:0 -4px}
.paper{--mute:#4d5550;--ink:#1b211f;--bad:#a3211a;position:relative;margin-top:-5px;background:linear-gradient(rgba(0,0,0,.28),transparent 9px) var(--paper);clip-path:inset(0 0 1px);color:var(--ink);padding:20px 14px 24px;font-family:var(--mono);font-size:.9375em;-webkit-mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/14px 100%;mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/14px 100%}
.shop{text-align:center;font-weight:700;overflow-wrap:anywhere;padding-bottom:10px;border-bottom:1px dashed #6f776f}
.sum ul{list-style:none;margin:8px 0 0;padding:0}
.sum li{display:flex;align-items:baseline;gap:6px;padding:4px 0}
.sum li::before{content:"";order:1;flex:1 0 10px;border-bottom:2px dotted #8b938b}
.sum li span:first-child{min-width:0;overflow-wrap:anywhere}
.sum li small{color:var(--mute);display:block}
.sum li span:last-child{order:2;white-space:nowrap;font-variant-numeric:tabular-nums}
.sum .help{margin-top:10px}
.tot{border-top:4px double var(--ink);margin-top:8px;padding-top:10px;display:flex;justify-content:space-between;align-items:baseline;gap:0 12px;flex-wrap:wrap}
.tot b{font-size:1.9em;line-height:1.15;letter-spacing:-.04em;font-variant-numeric:tabular-nums;margin-inline-start:auto}
.tot b.long{font-size:1.45em}
.hint{margin-top:10px;padding:6px 8px;background:#ffe07a;color:#3a2c00;font-size:.9375em}
.paper .note{margin-top:10px;text-align:center}
.sum>.note{margin-top:10px}
.go{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;margin-top:14px;padding:10px 16px;border:0;border-radius:5px;background:var(--c);color:var(--ct);font-weight:700;font-size:1.0625em;text-decoration:none;text-align:center;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,255,255,.4),inset 0 -4px 0 rgba(0,0,0,.28)}
.go:hover{filter:brightness(1.08)}
.go:active{box-shadow:inset 0 0 0 1px rgba(255,255,255,.4)}
.code{margin-top:14px}
.code label{display:block;font-size:.9375em;margin-bottom:4px}
.code .in{color:var(--ink);font-family:var(--mono);text-transform:uppercase}
.code .msg{margin-top:6px}
.code .msg:empty{display:none}
.again{display:block;width:100%;min-height:44px;margin-top:6px;border:0;background:none;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.two{display:flex;gap:8px;margin-top:10px}
.two button{flex:1;min-height:44px;border:1px solid #98a29b;border-radius:5px;background:none;cursor:pointer}
.two button:hover{background:#3d4643}
.msg{margin-top:10px;font-size:.9375em}
.msg.e{margin-top:10px;color:#ffb9b0}
.sum textarea{margin-top:10px;font-size:.875em;color:var(--ink);background:var(--key)}
.bar{position:sticky;bottom:0;display:flex;align-items:center;gap:12px;justify-content:space-between;background:var(--body);color:#f4f2e8;padding:0 16px 10px;padding-bottom:max(10px,env(safe-area-inset-bottom));z-index:1}
.bar>span{background:var(--paper);color:#1b211f;padding:9px 12px 6px;font-family:var(--mono);min-width:0}
.bar small{display:block;color:#4d5550;line-height:1.2}
.bar b{font-variant-numeric:tabular-nums;font-size:1.1875em;letter-spacing:-.03em}
.bar .go{width:auto;margin:10px 0 0;min-height:46px;flex:none}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.oops{padding:16px;border-inline-start:6px solid var(--bad)}
.oops summary{cursor:pointer;min-height:40px;padding-top:8px}
.oops li{overflow-wrap:anywhere}
@container (min-width:720px){
.main{display:grid;grid-template-columns:minmax(0,1fr) 340px;align-items:start}
.top{padding:22px 24px 0}
form{padding:20px 24px 24px}
.sum{position:sticky;top:12px;margin:0 20px 20px 0;border-radius:8px}
.bar{display:none}
.opts{grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
}
@media (prefers-reduced-motion:no-preference){
.new{animation:print .3s steps(16) backwards}
@keyframes print{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
}
`;
