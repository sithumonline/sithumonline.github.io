import React from "react";
import { renderToString } from "react-dom/server";

import App from "./App";
import { description, handle, links, name, site, topics } from "./profile";

const person = `${site}#person`;

const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${site}#website`,
      url: site,
      name,
      alternateName: [handle, "sithum.online"],
      inLanguage: "en",
      publisher: { "@id": person },
    },
    {
      "@type": "ProfilePage",
      "@id": `${site}#page`,
      url: site,
      name,
      description,
      inLanguage: "en",
      isPartOf: { "@id": `${site}#website` },
      mainEntity: { "@id": person },
    },
    {
      "@type": "Person",
      "@id": person,
      name,
      givenName: "Sithum",
      alternateName: [handle, "Sithum Bopitiya"],
      url: site,
      image: `${site}portrait-512.png`,
      description,
      knowsAbout: topics,
      sameAs: links.map((link) => link.uri),
    },
  ],
};

export const markup = () =>
  renderToString(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );

export const structuredData = JSON.stringify(graph);

export const llmsTxt = `# ${name}

> ${description}

This is the personal site of ${name}, known online as ${handle}.

## Profiles

${links.map((link) => `- [${link.name}](${link.uri})`).join("\n")}
`;
