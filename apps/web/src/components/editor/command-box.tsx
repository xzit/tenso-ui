"use client";

import {
  CodeBlock,
  CodeBlockTab,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
  Pre,
} from "@fumadocs/base-ui/components/codeblock";
import { Fragment } from "react";
import { PACKAGE_MANAGER_GROUP, PACKAGE_MANAGERS } from "~/lib/package-managers";

/**
 * Plain text as Shiki-style lines. Fumadocs pads code blocks on each `.line`, not on the
 * `<pre>`, so text without these spans sits against the left edge.
 */
function Lines({ text }: { text: string }) {
  return text.split("\n").map((line, index) => (
    <Fragment key={index}>
      {index > 0 && "\n"}
      <span className="line">{line}</span>
    </Fragment>
  ));
}

/** A copy-ready snippet, such as CSS. */
export function CommandBox({ title, code }: { title?: string; code: string }) {
  return (
    <CodeBlock title={title} className="my-0">
      <Pre>
        <code>
          <Lines text={code} />
        </code>
      </Pre>
    </CodeBlock>
  );
}

/**
 * `tenso-ui` commands with npm, pnpm, yarn and bun tabs, like `CliCommand` in the docs.
 * Each entry of `commands` is one command's arguments; continuation lines (starting with
 * spaces) are kept as they are. The tabs share the docs' group, so the pick is the same
 * everywhere.
 */
export function CliCommandBox({ commands }: { commands: string[] }) {
  return (
    <CodeBlockTabs defaultValue="npm" groupId={PACKAGE_MANAGER_GROUP} persist className="my-0">
      <CodeBlockTabsList>
        {PACKAGE_MANAGERS.map((pm) => (
          <CodeBlockTabsTrigger key={pm.name} value={pm.name}>
            {pm.name}
          </CodeBlockTabsTrigger>
        ))}
      </CodeBlockTabsList>
      {PACKAGE_MANAGERS.map((pm) => (
        <CodeBlockTab key={pm.name} value={pm.name}>
          <CodeBlock className="my-0">
            <Pre>
              <code>
                <Lines text={commands.map((args) => `${pm.run} tenso-ui ${args}`).join("\n")} />
              </code>
            </Pre>
          </CodeBlock>
        </CodeBlockTab>
      ))}
    </CodeBlockTabs>
  );
}
