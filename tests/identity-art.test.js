import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import kilo from "../characters/art/kilo.js";
import stitcho from "../characters/art/stitcho.js";
import chispin from "../characters/art/chispin.js";
import lilo from "../characters/art/lilo.js";
import stitch from "../characters/art/stitch.js";
import pikachu from "../characters/art/pikachu.js";
import { getArt, hasArt } from "../characters/art/index.js";

test("arte canónico kilo/stitcho/chispin con id propio", () => {
  assert.equal(kilo.id, "kilo");
  assert.equal(stitcho.id, "stitcho");
  assert.equal(chispin.id, "chispin");
  for (const art of [kilo, stitcho, chispin]) assert.equal(typeof art.draw, "function");
});

test("alias heredados de lectura resuelven al mismo arte (partidas/clientes antiguos)", () => {
  assert.equal(lilo, kilo);
  assert.equal(stitch, stitcho);
  assert.equal(pikachu, chispin);
  assert.equal(getArt("lilo"), kilo);
  assert.equal(getArt("stitch"), stitcho);
  assert.equal(getArt("pikachu"), chispin);
  assert.ok(hasArt("kilo") && hasArt("stitcho") && hasArt("chispin"));
});

test("guardián: el contenido vive en el canónico y el legado es solo shim", async () => {
  for (const [legacy, canon] of [["lilo", "kilo"], ["stitch", "stitcho"], ["pikachu", "chispin"]]) {
    const shim = await readFile(new URL(`../characters/art/${legacy}.js`, import.meta.url), "utf8");
    assert.ok(shim.includes(`export { default } from "./${canon}.js"`), `${legacy}.js debe re-exportar ${canon}.js`);
    assert.ok(shim.split("\n").length <= 5, `${legacy}.js no debe contener arte`);
    const body = await readFile(new URL(`../characters/art/${canon}.js`, import.meta.url), "utf8");
    assert.ok(body.length > 5000, `${canon}.js debe contener el arte`);
  }
  const index = await readFile(new URL("../characters/art/index.js", import.meta.url), "utf8");
  assert.ok(!index.includes('from "./lilo.js"') && !index.includes('from "./stitch.js"') && !index.includes('from "./pikachu.js"'),
    "el registro importa solo canónicos");
});
