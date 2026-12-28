import React from "react";
import { renderToString } from "react-dom/server";

import App from "./App";
import {
  city,
  description,
  education,
  employer,
  handle,
  jobTitle,
  links,
  name,
  site,
  topics,
  work,
} from "./profile";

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
      jobTitle,
      worksFor: { "@type": "Organization", ...employer },
      homeLocation: { "@type": "City", name: city },
      alumniOf: { "@type": "CollegeOrUniversity", name: "SLIIT" },
      knowsAbout: topics,
      sameAs: links.map((link) => link.uri),
    },
  ],
};

export { description };

export const markup = () =>
  renderToString(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );

export const structuredData = JSON.stringify(graph);

const list = (items) => items.map((item) => `- ${item}`).join("\n");

export const llmsTxt = `# ${name}

> ${description}

This is the personal site of ${name}, known online as ${handle}.

## Work

${list(work)}

## Education

${list(education)}

## Topics

${list(topics)}

## Profiles

${list(links.map((link) => `[${link.name}](${link.uri})`))}
`;
