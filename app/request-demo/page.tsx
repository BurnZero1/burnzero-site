import Image from "next/image";
import Link from "next/link";
import { pageMetadata, publicPages } from "@/lib/site";
import DemoRequestForm from "./DemoRequestForm";

const demo = publicPages.find((page) => page.path === "/request-demo")!;
export const metadata = pageMetadata({ title: demo.title, description: demo.description, path: demo.path });

export default function RequestDemoPage() {
  return (
    <div lang="es" className="bzd-site">
      <style>{styles}</style>
      <header>
        <nav aria-label="Navegación principal" className="bzd-wrap">
          <Link className="bzd-brand" href="/" aria-label="BurnZero, inicio">
            <Image src="/brand-logo.png" alt="" width={53} height={53} priority unoptimized />
            <span>
              Burn<span>Zero</span>
            </span>
          </Link>
          <Link className="bzd-back" href="/">
            Volver al inicio
          </Link>
        </nav>
      </header>
      <main className="bzd-wrap">
        <div className="bzd-copy">
          <p className="bzd-kicker">Demo de BurnZero</p>
          <h1>
            Veamos un caso <em>de tu empresa.</em>
          </h1>
          <p>
            Te mostramos cómo relacionar los consumos de tu operación con certificados de FONAFIFO y preparar
            el respaldo de una auditoría.
          </p>
          <p className="bzd-contact">
            ¿Prefieres escribirnos directamente?
            <br />
            <a href="mailto:chamorro@burn-zero.com">chamorro@burn-zero.com</a>
          </p>
        </div>
        <div className="bzd-panel">
          <DemoRequestForm />
        </div>
        <svg className="bzd-relief" viewBox="0 0 630 220" fill="none" aria-hidden="true">
          {Array.from({ length: 40 }, (_, i) => (
            <path
              key={i}
              stroke="currentColor"
              strokeWidth="1"
              d={
                "M-40 " +
                (98 + i * 4) +
                "C 100 " +
                (-15 + i * 2) +
                " 180 " +
                (207 + i * 4) +
                " 350 " +
                (87 + i * 3) +
                " S 582 " +
                (-20 + i * 5) +
                " 730 " +
                (121 + i * 4)
              }
            />
          ))}
        </svg>
      </main>
      <footer>
        <div className="bzd-wrap">
          <span>© {new Date().getFullYear()} BurnZero</span>
          <Link href="/#como-funciona">Cómo funciona</Link>
          <Link href="/#evidencia">Ver evidencia</Link>
          <Link href="/#preguntas">Preguntas frecuentes</Link>
          <a className="bzd-mobile-mail" href="mailto:chamorro@burn-zero.com">
            chamorro@burn-zero.com
          </a>
        </div>
      </footer>
    </div>
  );
}

const styles = `
.bzd-site{font:400 1rem/1.5 "Helvetica Neue",Helvetica,Arial,sans-serif;background:#0e1210;color:#f5f7f1;min-height:100svh;display:flex;flex-direction:column;isolation:isolate}
.bzd-site *{box-sizing:border-box}
.bzd-site :where(p,h1,h2){margin:0}
.bzd-site a{color:inherit;text-decoration:none}
.bzd-site a:hover{color:#b7ed69}
.bzd-site :focus-visible{outline:3px solid #8293f5;outline-offset:4px}
.bzd-wrap{width:min(86%,1370px);margin-inline:auto}
.bzd-site header{border-bottom:1px solid #ffffff28}
.bzd-site nav,.bzd-brand,.bzd-site footer .bzd-wrap{display:flex;align-items:center}
.bzd-site nav{justify-content:space-between;height:82px}
.bzd-site .bzd-brand{font:600 1.53rem/1 "Helvetica Neue",Arial,sans-serif;letter-spacing:-.055em;color:#b7ed69;gap:6px}
.bzd-brand img{display:block;object-fit:contain;width:53px;height:53px}
.bzd-brand span span{color:#f5f7f1}
.bzd-site .bzd-back{font-size:.94rem;border-bottom:1px solid #ffffff4d;padding-block:5px}
.bzd-site main{flex:1;position:relative;display:grid;grid-template-columns:45% 48%;justify-content:space-between;align-items:center;padding-block:clamp(44px,5.5vw,90px)}
.bzd-site .bzd-kicker{display:flex;gap:13px;align-items:center;font:500 .8rem/1.45 "SFMono-Regular",Consolas,monospace;letter-spacing:.11em;color:#b7ed69;text-transform:uppercase}
.bzd-kicker:before{content:"";width:32px;height:1px;background:currentColor}
.bzd-site h1{font-size:clamp(3rem,5.55vw,6rem);font-weight:500;letter-spacing:-.058em;line-height:1.035;margin-top:25px}
.bzd-site em{display:block;font:italic 400 1.08em/1.05 Georgia,serif;color:#b7ed69;letter-spacing:-.051em}
.bzd-copy{padding-bottom:65px}
.bzd-copy>h1+p{color:#c0c8c1;max-width:26em;font-size:clamp(1.08rem,1.4vw,1.25rem);margin-top:30px;line-height:1.55;text-wrap:pretty}
.bzd-site .bzd-contact{color:#b0bbb2;margin-top:36px;font-size:.96rem}
.bzd-contact a{display:inline-block;color:#eef5e8;border-bottom:1px solid #b7ed697a;margin-top:4px}
.bzd-site .bzd-relief{position:absolute;bottom:0;left:-8%;width:60%;height:auto;max-height:35%;color:#a1cc6a;opacity:.58;z-index:-1;mask-image:linear-gradient(180deg,transparent,#000)}
.bzd-panel{background:#f4f6f0;color:#172219;border-radius:12px;padding:clamp(26px,3.1vw,50px);box-shadow:0 32px 80px -40px #0009;min-width:0}
.bzd-site h2{font-size:clamp(1.7rem,2.1vw,2.5rem);letter-spacing:-.045em;font-weight:500;line-height:1.1;margin-bottom:7px}
.bzd-form{display:grid;gap:19px}
.bzd-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.bzd-form label{display:block;font-size:.94rem;font-weight:500;min-width:0}
.bzd-form label span{color:#58614f;font-size:.88rem;font-weight:400}
.bzd-form :is(input,textarea){display:block;appearance:none;background:white;font:400 1rem/1.4 "Helvetica Neue",Arial,sans-serif;padding:12px 14px;border-radius:6px;color:#172219;border:1px solid #aeb9a9;margin-top:6px;width:100%;min-width:0}
.bzd-form :is(input,textarea)::placeholder{color:#667062;opacity:1}
.bzd-form :is(input,textarea):focus{outline:2px solid #3e6724;outline-offset:1px}
.bzd-form textarea{resize:vertical;min-height:85px}
.bzd-form button{font:600 1rem/1.1 "Helvetica Neue",Arial,sans-serif;min-height:52px;cursor:pointer;width:100%;background:#b7ed69;border:0;border-radius:7px;color:#122008}
.bzd-form button:hover{background:#c9fb80}
.bzd-form button:disabled{opacity:.65;cursor:wait}
.bzd-site .bzd-error{color:#922718;font-size:.95rem}
.bzd-site .bzd-fine{text-align:center;color:#586452;font-size:.875rem;line-height:1.4}
.bzd-site footer{border-top:1px solid #ffffff28;color:#bbc7bc;font-size:.93rem}
.bzd-site footer .bzd-wrap{gap:16px 30px;flex-wrap:wrap;padding-block:28px}
.bzd-site footer span{margin-right:auto}
.bzd-success{padding-block:40px;overflow-wrap:anywhere}
.bzd-success svg{color:#406529;margin-bottom:23px}
.bzd-success p{margin-block:20px;color:#475346}
.bzd-site .bzd-success a{color:#315913;text-decoration:underline;text-underline-offset:4px}
@media(max-width:960px){.bzd-wrap{width:90%}.bzd-site main{grid-template-columns:43% 53%}.bzd-pair{grid-template-columns:1fr;gap:19px}}
.bzd-mobile-mail{display:none}
@media(max-width:780px){.bzd-mobile-mail{display:inline-block}.bzd-wrap{width:min(89%,580px)}.bzd-site main{grid-template-columns:100%;gap:28px;padding:42px 0 55px}.bzd-copy{padding:0}.bzd-site .bzd-contact,.bzd-site .bzd-relief{display:none}.bzd-site h1{font-size:clamp(2.45rem,10.1vw,4rem);margin-top:16px}.bzd-copy>h1+p{font-size:1rem;margin-top:16px}.bzd-site nav{height:68px}.bzd-site .bzd-brand{font-size:1.28rem;gap:3px}.bzd-brand img{width:41px;height:41px}.bzd-site .bzd-back{font-size:.875rem}.bzd-site footer span{width:100%}.bzd-panel{padding:26px 19px}.bzd-form,.bzd-pair{gap:15px}}
`;