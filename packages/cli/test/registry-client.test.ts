import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { setTimeout } from "node:timers/promises";
import { defaultConfig } from "../src/config.js";
import { fetchRegistryIndex } from "../src/registry-client.js";

const children: ChildProcess[] = [];
afterEach(() => {
  for (const child of children.splice(0)) child.kill();
});

/**
 * A registry with an empty index, in its own process so it keeps running while
 * the test blocks this one. `cut` is how many requests lose their connection
 * with no answer, and `half` how many lose it halfway through one; `idle`
 * resets each connection that many ms after answering.
 */
async function registry({ cut = 0, half = 0, idle = 0 }) {
  const source = `
    let cut = ${cut};
    let half = ${half};
    let requests = 0;
    process.on("message", () => process.send(requests));
    const server = require("node:http").createServer((req, res) => {
      requests++;
      if (cut-- > 0) return req.socket.destroy();
      res.setHeader("content-type", "application/json");
      if (half-- > 0) {
        res.setHeader("content-length", 2);
        return res.write("[", () => req.socket.destroy());
      }
      res.end("[]");
      if (${idle}) setTimeout(() => req.socket.resetAndDestroy(), ${idle});
    });
    server.listen(0, "127.0.0.1", () => process.send(server.address().port));
  `;
  const child = spawn(process.execPath, ["-e", source], { stdio: ["ignore", "inherit", "inherit", "ipc"] });
  children.push(child);
  const [port] = await once(child, "message");
  const config = defaultConfig();
  config.registries["@tenso-ui"] = `http://127.0.0.1:${port}/{name}.json`;
  const requests = async () => {
    child.send("count");
    const [count] = await once(child, "message");
    return count;
  };
  return { config, requests };
}

describe("registry connections", () => {
  test("connections closed while a package install blocks the process aren't reused", async () => {
    const { config, requests } = await registry({ idle: 100 });
    // Two, because sending the request once more would hide a single one.
    await Promise.all([fetchRegistryIndex(config), fetchRegistryIndex(config)]);
    // The connections go back to the pool a moment after the answers are read.
    await setTimeout(20);
    spawnSync(process.execPath, ["-e", "setTimeout(() => {}, 600)"]);
    assert.deepEqual(await fetchRegistryIndex(config), []);
    assert.equal(await requests(), 3);
  });

  test("a request that loses its connection is sent once more", async () => {
    const { config, requests } = await registry({ cut: 1 });
    assert.deepEqual(await fetchRegistryIndex(config), []);
    assert.equal(await requests(), 2);
  });

  test("a request whose answer is cut halfway is sent once more", async () => {
    const { config, requests } = await registry({ half: 1 });
    assert.deepEqual(await fetchRegistryIndex(config), []);
    assert.equal(await requests(), 2);
  });

  test("a registry that keeps closing the connection fails after two tries", async () => {
    const { config, requests } = await registry({ cut: 10 });
    await assert.rejects(fetchRegistryIndex(config), /Couldn't reach http/);
    assert.equal(await requests(), 2);

    const halfway = await registry({ half: 10 });
    await assert.rejects(fetchRegistryIndex(halfway.config), /Couldn't reach http/);
  });
});
