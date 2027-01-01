import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { networkOf, visitorOf } from "./visitor";

const before = process.env.RENDER;
afterEach(() => {
    if (before === undefined) delete process.env.RENDER;
    else process.env.RENDER = before;
});

const from = (ip: string, header?: string | string[]) => visitorOf({ ip, headers: header === undefined ? {} : { "cf-connecting-ip": header } });

test("on Render, visitors behind the same proxy are told apart", () => {
    process.env.RENDER = "true";
    assert.notEqual(from("172.70.0.1", "203.0.113.5"), from("172.70.0.1", "203.0.113.6"));
    assert.equal(from("172.70.0.1", "203.0.113.5"), from("172.70.0.2", "203.0.113.5"));
    assert.equal(from("172.70.0.1", "anything"), "172.70.0.1");
    assert.equal(from("172.70.0.1"), "172.70.0.1");
});

test("anywhere else the header proves nothing", () => {
    delete process.env.RENDER;
    assert.equal(from("198.51.100.7", "203.0.113.5"), "198.51.100.7");
});

test("the addresses of one IPv6 connection count as one visitor", () => {
    assert.equal(networkOf("2401:4900:1c5a:7b2e:a1b2:c3d4:e5f6:1"), networkOf("2401:4900:1c5a:7b2e::9"));
    assert.notEqual(networkOf("2401:4900:1c5a:7b2e::9"), networkOf("2401:4900:1c5a:7b2f::9"));
    assert.equal(networkOf("2001:db8::1"), "2001:db8:0:0");
    assert.equal(networkOf("::1"), "0:0:0:0");
    assert.equal(networkOf("::ffff:203.0.113.5"), "203.0.113.5");
});
