import React from "react";
import {
  FaDev,
  FaMedium,
  FaFacebookSquare,
  FaGithubSquare,
  FaInstagramSquare,
  FaLinkedin,
  FaStackOverflow,
  FaTwitterSquare,
} from "react-icons/fa";

import portrait from "./assets/images/portrait.webp";
import HuggingFace from "./huggingface";
import { city, employer, links, name } from "./profile";
import Stage from "./Stage";

const icons = {
  GitHub: FaGithubSquare,
  Medium: FaMedium,
  Facebook: FaFacebookSquare,
  Instagram: FaInstagramSquare,
  LinkedIn: FaLinkedin,
  "Stack Overflow": FaStackOverflow,
  Twitter: FaTwitterSquare,
  DEV: FaDev,
  "Hugging Face": HuggingFace,
};

const loadPipes = () => import("./three/pipes");
const loadMasthead = () => import("./three/masthead");

// The build renders this page to HTML in Node, where there is no window.
const moving =
  typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Roughens the edges of anything stamped in red, like ink on cheap paper. */
function InkFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <filter id="ink" x="-10%" y="-20%" width="120%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.05 0.08" numOctaves="2" seed="7" />
        <feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

function Stamp({ children }) {
  return <strong className="stamp">{children}</strong>;
}

function App() {
  return (
    <>
      <InkFilter />
      <div className="screen">
        <Stage load={loadPipes} playing={moving} className="h-full" />
      </div>

      <main className="desk">
        <header className="masthead">
          <h1 className="sr-only">{name}</h1>
          <Stage
            load={loadMasthead}
            playing={moving}
            className="masthead-stage"
            fallback={
              <div className="flex items-end gap-5">
                <img src={portrait} alt={`Portrait of ${name}`} width="512" height="512" className="portrait" />
                <span className="wordmark" aria-hidden="true">
                  Sithum
                </span>
              </div>
            }
          />
        </header>

        <p className="mt-8 leading-loose">
          {name}, a <Stamp>Gopher</Stamp> and <Stamp>Linux lover</Stamp>.
        </p>
        <p className="mt-4 max-w-[62ch] leading-relaxed text-ash">
          Backend engineer at{" "}
          <a href={employer.url} className="cite">
            {employer.name}
          </a>{" "}
          in {city}. I build Go services that connect payments to more than 30 point-of-sale
          systems, used by thousands of restaurants. I studied software engineering at SLIIT and
          the University of Malaya.
        </p>

        <nav aria-label="Profiles" className="mt-8">
          <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3">
            {links.map((link) => {
              const Icon = icons[link.name];
              return (
                <li key={link.uri}>
                  <a href={link.uri} target="_blank" rel="me noopener noreferrer" className="profile">
                    <Icon className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                    {link.name}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <footer className="mt-10 text-ash">
          Styled after{" "}
          <a href="https://blood-lang.org" className="cite">
            Blood
          </a>
          .{" "}
          <a href="https://github.com/sithumonline/sithumonline.github.io" className="cite">
            Source
          </a>
        </footer>
      </main>
    </>
  );
}

export default App;
