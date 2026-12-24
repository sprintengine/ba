/** The review step's collapsible customer groups and booking questions sections, and jumping to their problems. */
import { questionKinds } from "@/lib/copy/services";
import { containing } from "@/test/containing";
import { formErrors } from "@/lib/copy/shared";
import {
  checkStep,
  groupsPart,
  questionsPart,
  resourcesPart,
  setupErrors,
  setupFieldNames,
} from "@/lib/copy/setup";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GROUP_LIMITS, QUESTION_LIMITS } from "@/lib/validation/limits";
import { expectNoAxeViolations } from "@/test/axe";
import { must } from "@/test/must";
import { createButton, fixture, mockOnboardingApi, renderReview, rowToggle, paste } from "./render";

beforeEach(() => {
  window.scrollTo = vi.fn();
  mockOnboardingApi();
});
afterEach(() => vi.unstubAllGlobals());

const groupsToggle = () => screen.getByRole("button", { name: /customer groups/i });
const questionsToggle = () => screen.getByRole("button", { name: containing(questionsPart.title) });

describe("Customer groups", () => {
  it("is collapsed to a summary and opens from the keyboard", async () => {
    const user = userEvent.setup();
    const { container } = renderReview();
    const toggle = groupsToggle();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("Members");
    expect(screen.queryByRole("textbox", { name: groupsPart.name })).not.toBeInTheDocument();

    toggle.focus();
    await user.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("textbox", { name: groupsPart.name })).toHaveValue("Members");
    await expectNoAxeViolations(container);

    await user.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("adds, validates, restricts and removes groups", async () => {
    const user = userEvent.setup();
    renderReview();
    await user.click(groupsToggle());
    await user.click(screen.getByRole("button", { name: groupsPart.add }));

    const [members, added] = screen.getAllByRole("textbox", { name: groupsPart.name });
    expect(added).toHaveValue(groupsPart.newName);
    expect(added).toHaveAttribute("maxLength", String(GROUP_LIMITS.name));
    await user.clear(must(added, "new group"));
    expect(added).toHaveAccessibleDescription(setupErrors.groupName);
    await paste(user, must(added, "new group"), "members");
    expect(added).toHaveAccessibleDescription(setupErrors.groupNameUsed);
    await user.clear(must(added, "new group"));
    await paste(user, must(added, "new group"), "Students");
    expect(added).not.toHaveAttribute("aria-invalid");
    expect(members).toHaveValue("Members");

    const descriptions = screen.getAllByRole("textbox", { name: groupsPart.description });
    await paste(user, must(descriptions[1], "new description"), "Full-time students");

    const restricted = screen.getAllByRole("switch", { name: containing(groupsPart.ownTimesOnly) });
    expect(restricted[0]).toBeChecked();
    await user.click(must(restricted[1], "Students restricted"));
    expect(restricted[1]).toBeChecked();

    // Both remove buttons (icon on large screens, text on small) are named for the group.
    expect(screen.getAllByRole("button", { name: "Remove Students" })).toHaveLength(2);
    await user.click(must(screen.getAllByRole("button", { name: "Remove Students" })[0], "Remove Students"));
    expect(screen.getAllByRole("textbox", { name: groupsPart.name })).toHaveLength(1);
    expect(groupsToggle()).toHaveTextContent("Members");
  });

  it("says groups are optional when there are none", () => {
    renderReview({ ...fixture(), customerGroups: [], services: [], resources: [] });
    expect(groupsToggle()).toHaveTextContent(groupsPart.summaryEmpty);
  });
});

describe("Booking questions", () => {
  it("edits a question: label, help, answer type, service and switches", async () => {
    const user = userEvent.setup();
    const { container } = renderReview();
    await user.click(questionsToggle());
    expect(questionsToggle()).toHaveTextContent(questionsPart.summary(2));

    await user.click(rowToggle(/^Vehicle registration/));
    const label = screen.getByRole("textbox", { name: /^Question/ });
    expect(label).toHaveAttribute("maxLength", String(QUESTION_LIMITS.label));
    await expectNoAxeViolations(container);

    await user.clear(label);
    expect(label).toHaveAccessibleDescription(setupErrors.question);
    await paste(user, label, "Registration");
    await paste(
      user,
      screen.getByRole("textbox", { name: containing(questionsPart.helpText) }),
      "As on the windscreen",
    );

    await user.click(screen.getByRole("combobox", { name: questionsPart.askFor }));
    await user.click(await screen.findByRole("option", { name: "Full valet" }));
    expect(screen.getByRole("combobox", { name: questionsPart.askFor })).toHaveTextContent("Full valet");

    await user.click(screen.getByRole("switch", { name: containing(questionsPart.private) }));
    await user.click(screen.getByRole("switch", { name: containing(questionsPart.required) }));
    const row = screen.getByRole("button", { name: /^Registration/, expanded: true });
    expect(row).toHaveTextContent(
      `Short answer · ${questionsPart.canSkip} · ${questionsPart.onlyFor("Full valet")}`,
    );
    expect(row).toHaveTextContent(questionsPart.private);
  });

  it("turns a question into a dropdown with choices that must not be blank", async () => {
    const user = userEvent.setup();
    renderReview();
    await user.click(questionsToggle());
    await user.click(rowToggle(/^Vehicle registration/));

    const kind = screen.getByRole("combobox", { name: questionsPart.answerType });
    kind.focus();
    await user.keyboard("{Enter}");
    await user.click(await screen.findByRole("option", { name: questionKinds.select }));
    expect(screen.getByRole("textbox", { name: "Choice 1" })).toHaveValue("Option 1");
    expect(screen.getByRole("textbox", { name: "Choice 2" })).toHaveValue("Option 2");

    await user.click(screen.getByRole("button", { name: questionsPart.addChoice }));
    const third = screen.getByRole("textbox", { name: "Choice 3" });
    expect(third).toHaveAttribute("aria-invalid", "true");
    expect(third).toHaveAccessibleDescription(formErrors.choices.empty);
    expect(screen.getByRole("textbox", { name: "Choice 1" })).not.toHaveAttribute("aria-invalid");

    await paste(user, third, "Van");
    expect(third).not.toHaveAttribute("aria-invalid");
    await user.click(screen.getByRole("button", { name: "Remove choice Option 1" }));
    expect(screen.getByRole("textbox", { name: "Choice 1" })).toHaveValue("Option 2");
  });

  it("adds a question opened for editing and removes it", async () => {
    const user = userEvent.setup();
    renderReview({ ...fixture(), questions: [] });
    expect(questionsToggle()).toHaveTextContent(questionsPart.summaryEmpty);
    await user.click(questionsToggle());
    await user.click(screen.getByRole("button", { name: questionsPart.add }));
    expect(
      screen.getByRole("button", { name: containing(questionsPart.noName), expanded: true }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /^Question/ })).toHaveAccessibleDescription(
      setupErrors.question,
    );

    await user.click(screen.getByRole("button", { name: questionsPart.remove }));
    expect(screen.queryByRole("button", { name: containing(questionsPart.noName) })).not.toBeInTheDocument();
  });
});

describe("Jumping to a problem", () => {
  it("Create opens the collapsed questions section, expands the question and focuses the field", async () => {
    const user = userEvent.setup();
    const setup = fixture();
    renderReview({
      ...setup,
      questions: setup.questions.map((q, i) => (i === 1 ? { ...q, label: "" } : q)),
    });
    expect(questionsToggle()).toHaveAttribute("aria-expanded", "false");

    await user.click(createButton());
    expect(screen.getAllByRole("alert").some((el) => el.textContent.includes(checkStep.toFixFirst(1)))).toBe(
      true,
    );
    expect(questionsToggle()).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("button", { name: containing(questionsPart.noName), expanded: true }),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("textbox", { name: /^Question/ })).toHaveFocus());
  });

  it("opens the groups section and a resource row from the problem list", async () => {
    const user = userEvent.setup();
    const setup = fixture();
    renderReview({
      ...setup,
      customerGroups: setup.customerGroups.map((g) => ({ ...g, name: "" })),
      resources: setup.resources.map((r, i) => (i === 2 ? { ...r, capacity: 0 } : r)),
    });
    const problem = (name: RegExp) =>
      must(screen.getAllByRole("button", { name })[0], `problem ${String(name)}`);
    await user.click(problem(containing(`Alex Morgan · ${setupFieldNames.fields.capacity}`)));
    expect(screen.getByRole("button", { name: /^Alex Morgan/, expanded: true })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: containing(resourcesPart.howMany) })).toHaveFocus(),
    );

    await user.click(problem(containing(setupErrors.groupName)));
    expect(groupsToggle()).toHaveAttribute("aria-expanded", "true");
  });
});
