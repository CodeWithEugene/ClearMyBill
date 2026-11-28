// Renders the made-up group chat (shot 1) at phone size, 3x, for the composition.
import { chromium } from "./lib.mjs";
const b = await chromium.launch({ channel: "chrome" });
const p = await (await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3 })).newPage();
await p.goto("file:///Users/eugenius/Work/ClearMyBill/docs/hackathon/video/assets/whatsapp.html");
await p.screenshot({ path: "/Users/eugenius/Work/ClearMyBill/docs/hackathon/video/composition/assets/chat.png" });
await b.close();
