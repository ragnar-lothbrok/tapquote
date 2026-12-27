export default `
:host{display:block;contain:inline-size;color-scheme:light;text-align:start}
*{box-sizing:border-box}
[hidden]{display:none!important}
.w{container-type:inline-size;color:#1c1f23;background:#fff;font-size:16px;line-height:1.45;font-weight:400;letter-spacing:normal;text-transform:none;font-style:normal;border:1px solid #d9dce1;border-radius:14px;--line:#d9dce1;--soft:#f5f6f8;--mute:#5a616b;--bad:#b3261e}
button,input,textarea{font:inherit;color:inherit;letter-spacing:inherit}
:focus-visible{outline:3px solid #1c1f23;outline-offset:2px}
.top{padding:18px 16px 0}
h2,h3,p{margin:0}
h2{font-size:1.35em;line-height:1.25;font-weight:700;overflow-wrap:anywhere}
h3{font-size:1em;font-weight:700}
.intro,.help,.note{color:var(--mute);white-space:pre-line;overflow-wrap:anywhere}
.intro{margin-top:6px}
.help,.note{font-size:.875em}
.langs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.langs button{background:none;border:1px solid var(--line);border-radius:99px;padding:6px 14px;min-height:36px;cursor:pointer}
.langs button[aria-pressed=true]{background:#1c1f23;border-color:#1c1f23;color:#fff}
form{padding:16px;display:grid;gap:22px;min-width:0}
fieldset,.f{border:0;margin:0;padding:0;min-width:0}
.q{display:block;font-weight:600;padding:0;margin-bottom:6px;overflow-wrap:anywhere}
.q small{font-weight:400;color:var(--mute);font-size:.875em}
.q+.help{margin:-2px 0 8px}
.opts{display:grid;gap:8px}
.o{display:flex;align-items:center;gap:10px;border:1px solid #b9bfc8;border-radius:10px;padding:10px 12px;min-height:48px;cursor:pointer}
label.o:hover{border-color:#6b727d}
.o:has(input:checked){border-color:var(--c);box-shadow:inset 0 0 0 1px var(--c)}
.o input[type=radio],.o input[type=checkbox]{width:20px;height:20px;margin:0;flex:none;accent-color:var(--c)}
.ph{width:56px;height:56px;flex:none;border-radius:8px;object-fit:cover;background:var(--soft)}
.o .n{flex:1;min-width:0;overflow-wrap:anywhere}
.o .n small{display:block;color:var(--mute);font-size:.875em}
.p{color:var(--mute);font-size:.9375em;text-align:end;font-variant-numeric:tabular-nums;max-width:45%}
.in{width:100%;border:1px solid #868d98;border-radius:10px;padding:10px 12px;min-height:48px;background:#fff}
textarea.in{min-height:84px;resize:vertical;display:block}
.bad .in,.bad .o{border-color:var(--bad)}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.row label{font-size:.875em;color:var(--mute);flex:1;min-width:90px}
.step{display:inline-flex;align-items:center;gap:4px;flex:none}
.step button{width:44px;height:44px;border:1px solid #868d98;border-radius:10px;background:#fff;font-size:1.3em;line-height:1;cursor:pointer}
.step button:disabled{opacity:.35;cursor:default}
.step .in{width:84px;text-align:center;padding:8px 4px;min-height:44px}
.box .o{flex-wrap:wrap;cursor:default}
.box .o .n{flex:1 1 100px}
.box .step .in{width:48px}
.box .p{max-width:none;display:block;text-align:start}
.prog{font-size:.9375em;margin-top:8px;font-weight:600}
.e{color:var(--bad);font-size:.9375em;margin-top:6px;font-weight:600}
.sum{background:var(--soft);padding:16px;border-radius:0 0 13px 13px;min-width:0}
.sum ul{list-style:none;margin:10px 0 0;padding:0}
.sum li{display:flex;justify-content:space-between;gap:12px;padding:5px 0}
.sum li span:first-child{min-width:0;overflow-wrap:anywhere}
.sum li small{color:var(--mute);display:block}
.sum li span:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}
.tot{border-top:1px solid #b9bfc8;margin-top:10px;padding-top:10px;display:flex;justify-content:space-between;align-items:baseline;gap:4px 12px;flex-wrap:wrap}
.tot b{font-size:1.4em;font-variant-numeric:tabular-nums}
.hint{margin-top:10px;padding:8px 12px;border-radius:8px;background:#fff4d6;color:#4a3600;font-size:.9375em}
.sum .note{margin-top:8px}
.go{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;margin-top:14px;padding:10px 16px;border:0;border-radius:10px;background:var(--c);color:var(--ct);font-weight:700;text-decoration:none;text-align:center;cursor:pointer}
.go:hover{filter:brightness(.93)}
.two{display:flex;gap:8px;margin-top:8px}
.two button{flex:1;min-height:44px;border:1px solid #868d98;border-radius:10px;background:#fff;cursor:pointer}
.msg{margin-top:10px;font-size:.9375em}
.msg.e{margin-top:10px}
.sum textarea{margin-top:8px;font-size:.875em}
.bar{position:sticky;bottom:0;display:flex;align-items:center;gap:12px;justify-content:space-between;background:#fff;border-top:1px solid var(--line);padding:10px 16px;padding-bottom:max(10px,env(safe-area-inset-bottom));box-shadow:0 -4px 14px rgba(0,0,0,.08);z-index:1}
.bar small{display:block;color:var(--mute);line-height:1.2}
.bar b{font-variant-numeric:tabular-nums;font-size:1.0625em}
.bar .go{width:auto;margin:0;min-height:44px;flex:none}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.oops{padding:16px}
.oops li{overflow-wrap:anywhere}
@container (min-width:720px){
.main{display:grid;grid-template-columns:minmax(0,1fr) 320px;align-items:start}
.top{padding:22px 24px 0}
form{padding:20px 24px 24px}
.sum{position:sticky;top:12px;margin:20px 20px 20px 0;border-radius:12px}
.bar{display:none}
.opts{grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
}
@media (prefers-reduced-motion:no-preference){.o{transition:border-color .12s}}
`;
