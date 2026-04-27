import { writeFile } from "node:fs/promises";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

("för att köra = node wiki.mjs 'elon_musk'");

async function wiki(sökord) {
  const url = new URL("https://sv.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    maxlag: "5",
    generator: "search",
    gsrsearch: sökord,
    gsrlimit: "1",
    prop: "extracts|info|pageprops",
    redirects: "true",
    explaintext: "true",
    inprop: "url|length",
  });

  const res = await fetch(url, {
    headers: { "User-Agent": "WikiTest/1.0 (ludvig@example.com)" },
  });

  const data = await res.json();
  if (!data.query) return null;

  const sida = data.query.pages[0];
  return {
    grundinfo: {
      titel: sida.title,
      pageid: sida.pageid,
      url: sida.fullurl,
      längdIBytes: sida.length,
      senastÄndrad: sida.touched,
      wikidataId: sida.pageprops?.wikibase_item,
      kortBeskrivning: sida.pageprops?.["wikibase-shortdesc"],
    },
    text: {
      antalTecken: sida.extract?.length ?? 0,
      antalOrd: sida.extract?.split(/\s+/).length ?? 0,
      fullText: sida.extract,
    },
  };
}

// ── Kör scriptet ──
const sökord = process.argv[2];

if (!sökord) {
  console.log('Ange en artikel: node wiki.mjs "elon musk"');
  process.exit(1);
}

console.log(`Hämtar: ${sökord}...`);
const resultat = await wiki(sökord);

if (!resultat) {
  console.log("Hittade ingen artikel.");
  process.exit(1);
}

const filnamn = `${sökord.toLowerCase().replace(/\s+/g, "_")}.json`;
await writeFile(filnamn, JSON.stringify(resultat, null, 2), "utf-8");

console.log(`✓ Sparat till ${filnamn}`);
console.log(
  `\nArtikel: ${resultat.grundinfo.titel} (${resultat.text.antalOrd} ord)`,
);

// ── Interaktiv sökning ──
// ── Interaktiv sökning ──
const rl = readline.createInterface({ input, output });
const text = resultat.text.fullText ?? "";
const textLower = text.toLowerCase(); // för case-insensitive jämförelse

console.log(
  `\nSkriv ett eller flera ord (separerade med mellanslag). Skriv "quit" för att avsluta.\n`,
);

// Hjälpfunktion: är tecknet en bokstav eller siffra?
function ärOrdTecken(tecken) {
  if (tecken === undefined) return false; // utanför texten = ordgräns
  return /[a-zA-ZåäöÅÄÖ0-9_]/.test(tecken);
}

while (true) {
  const inputRad = await rl.question("Sökord: ");

  if (inputRad.toLowerCase() === "quit" || inputRad === "") {
    break;
  }

  const ord = inputRad.split(/\s+/);

  console.log("");
  for (const o of ord) {
    const oLower = o.toLowerCase();
    let antal = 0;
    let position = 0;

    while (position <= textLower.length - oLower.length) {
      let match = true;
      let i = 0;

      while (i < oLower.length) {
        if (textLower[position + i] !== oLower[i]) {
          match = false;
          break;
        }
        i++;
      }

      if (match) {
        // Kolla att det är ett HELT ord
        const teckenFöre = textLower[position - 1];
        const teckenEfter = textLower[position + oLower.length];

        const ärHeltOrd = !ärOrdTecken(teckenFöre) && !ärOrdTecken(teckenEfter);

        if (ärHeltOrd) {
          antal++;
        }

        position += oLower.length;
      } else {
        position++;
      }
    }

    if (antal > 0) {
      console.log(`  ✓ "${o}" — ${antal} gånger`);
    } else {
      console.log(`  ✗ "${o}" — finns inte`);
    }
  }
  console.log("");
}

rl.close();
console.log("Hejdå!");
