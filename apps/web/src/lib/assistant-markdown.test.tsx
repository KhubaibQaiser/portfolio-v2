// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { AssistantMarkdown } from "@/components/chat/assistant-markdown";

afterEach(cleanup);

it("supports bare line breaks in Markdown table cells without interpreting other HTML", () => {
  const { container } = render(
    <AssistantMarkdown
      content={[
        "| What | Details |",
        "| --- | --- |",
        "| Tools | **Web**<br>TypeScript<br/>React<BR />CSS |",
        '| Example | `<br>` <br class="unsafe"> <button>click</button> |',
      ].join("\n")}
    />,
  );
  expect(container.querySelectorAll("td br")).toHaveLength(3);
  expect(container.querySelector("strong")?.textContent).toBe("Web");
  expect(container.querySelector("code")?.textContent).toBe("<br>");
  expect(container.querySelector("button, .unsafe")).toBeNull();
  expect(container.textContent).toContain("<button>click</button>");
});
