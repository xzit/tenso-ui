import assert from "node:assert/strict";
import { describe, test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const attribute = (html: string, name: string) => new RegExp(` ${name}="([^"]*)"`).exec(html)?.[1];

describe("field", () => {
  test("joins the label, the help and the error to the control", () => {
    const html = renderToStaticMarkup(
      <Field label="Email" description="Help" error="Wrong">
        <Input name="email" aria-describedby="mine" />
      </Field>,
    );
    const id = attribute(html, "for")!;
    const input = /<input[^>]*>/.exec(html)![0];
    assert.equal(attribute(input, "id"), id);
    assert.equal(attribute(input, "aria-invalid"), "true");
    assert.equal(attribute(input, "aria-describedby"), `mine ${id}-description ${id}-error`);
    for (const part of ["description", "error"]) assert.ok(html.includes(`id="${id}-${part}"`));
  });

  test("keeps the control's own id, and marks nothing when the value is right", () => {
    const html = renderToStaticMarkup(
      <Field label="Email">
        <Input id="email" />
      </Field>,
    );
    assert.equal(attribute(html, "for"), "email");
    assert.doesNotMatch(html, / (aria-invalid|aria-describedby|data-invalid|role)=/);
  });
});
