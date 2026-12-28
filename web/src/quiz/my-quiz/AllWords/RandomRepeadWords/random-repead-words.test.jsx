import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import useVocabulary from "../../../../context/vocabulary/useVocabulary";
import { toast } from "react-toastify";
import i18n from "../../../../i18n/i18n";
import RandomRepeadWords from "./random-repead-words";

vi.mock("../../../../context/vocabulary/useVocabulary", () => ({ default: vi.fn() }));
vi.mock("../../../../hooks/useScreenWakeLock", () => ({ default: () => false }));
vi.mock("react-toastify", () => ({ toast: { error: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  localStorage.clear();
});

async function setup(fetchWord = vi.fn().mockResolvedValue([
  { translations: [{ word: "Haus" }, { word: "house" }] },
  { translations: [{ word: "Katze" }, { word: "cat" }] },
])) {
  vi.useFakeTimers();
  useVocabulary.mockReturnValue({ getRandomRepeatWords: fetchWord });
  vi.stubGlobal("speechSynthesis", { speak: vi.fn(), cancel: vi.fn() });
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(text) { this.text = text; } });
  let result;
  await act(async () => {
    result = render(<MemoryRouter initialEntries={["/?language=2"]}><RandomRepeadWords /></MemoryRouter>);
  });
  return {
    ...result, fetchWord,
    button: result.container.querySelector('button[name="random-repeat"]'),
    hideAnswer: result.container.querySelector('button[name="toggle-answer"]'),
    pauseSelect: result.container.querySelector('select[name="pause"]'),
    manual: result.container.querySelector('input[name="manual"]'),
    getNext: () => result.container.querySelector('button[name="next-word"]'),
    openSettings: result.container.querySelector('button[name="open-settings"]'),
    closeSettings: result.container.querySelector('button[name="close-settings"]'),
    settingsDialog: result.container.querySelector('dialog dialog'),
    status: result.container.querySelector('[role="status"]'),
  };
}

it("saves pause seconds and restores the selection on reopening", async () => {
  const { pauseSelect, unmount } = await setup();
  fireEvent.change(pauseSelect, { target: { value: "3000" } });
  expect(localStorage.getItem("random-repeat-words:pause-seconds")).toBe("3");
  unmount();
  const reopened = await setup();
  expect(reopened.pauseSelect.value).toBe("3000");
});

it("defaults to one second for an invalid saved pause", async () => {
  localStorage.setItem("random-repeat-words:pause-seconds", "invalid");
  const { pauseSelect } = await setup();
  expect(pauseSelect.value).toBe("1000");
});

it("hides the answer from assistive technology and keeps a stable heading", async () => {
  const { container, hideAnswer } = await setup(vi.fn().mockResolvedValue([
    { translations: [{ word: "Haus", language_code: "de" }, { word: "house", language_code: "en" }] },
  ]));
  const answer = document.getElementById(hideAnswer.getAttribute("aria-controls"));
  expect(container.querySelector('[data-word="source"]').getAttribute("lang")).toBe("de");
  expect(answer.getAttribute("lang")).toBe("en");
  expect(answer.getAttribute("aria-hidden")).toBe("false");
  fireEvent.click(hideAnswer);
  expect(answer.getAttribute("aria-hidden")).toBe("true");
  expect(hideAnswer.getAttribute("aria-pressed")).toBe("true");
  expect(container.querySelector("h1").textContent).toBe(i18n.t("YOUR_VOCABULARY.REPEAT_TITLE"));
});

it("opens settings in a separate dialog and stops playback without refetching", async () => {
  const { button, openSettings, closeSettings, settingsDialog, fetchWord } = await setup();
  settingsDialog.showModal = vi.fn(() => settingsDialog.setAttribute("open", ""));
  settingsDialog.close = vi.fn(() => settingsDialog.removeAttribute("open"));
  expect(settingsDialog.hasAttribute("open")).toBe(false);
  fireEvent.click(button);
  fireEvent.click(openSettings);
  expect(settingsDialog.showModal).toHaveBeenCalledTimes(1);
  expect(settingsDialog.hasAttribute("open")).toBe(true);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(fetchWord).toHaveBeenCalledTimes(1);
  fireEvent.click(closeSettings);
  expect(settingsDialog.hasAttribute("open")).toBe(false);
});

it("supports a longer pause and resumes the current concept", async () => {
  const { button, pauseSelect } = await setup();
  fireEvent.change(pauseSelect, { target: { value: "3000" } });
  fireEvent.click(button);
  await act(async () => window.speechSynthesis.speak.mock.calls[0][0].onend());
  await act(async () => window.speechSynthesis.speak.mock.calls[1][0].onend());
  await act(async () => vi.advanceTimersByTime(2999));
  expect(window.speechSynthesis.speak).toHaveBeenCalledTimes(2);
  await act(async () => vi.advanceTimersByTime(1));
  expect(window.speechSynthesis.speak.mock.calls[2][0].text).toBe("Katze");
  fireEvent.click(button);
  fireEvent.click(button);
  expect(window.speechSynthesis.speak.mock.calls[3][0].text).toBe("Katze");
});

it("supports manual navigation and stops after speaking one pair", async () => {
  const { button, manual, getNext, fetchWord } = await setup();
  expect(getNext().disabled).toBe(true);
  fireEvent.click(manual);
  expect(getNext().disabled).toBe(false);
  expect(getNext().parentElement).toBe(button.parentElement);
  fireEvent.click(getNext());
  fireEvent.click(button);
  expect(window.speechSynthesis.speak.mock.calls[0][0].text).toBe("Katze");
  await act(async () => window.speechSynthesis.speak.mock.calls[0][0].onend());
  await act(async () => window.speechSynthesis.speak.mock.calls[1][0].onend());
  await act(async () => vi.advanceTimersByTime(10000));
  expect(window.speechSynthesis.speak).toHaveBeenCalledTimes(2);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(fetchWord).toHaveBeenCalledTimes(1);
  fireEvent.click(manual);
  expect(getNext().disabled).toBe(true);
});

it("updates playback labels when the interface language changes without restarting speech", async () => {
  const { button, fetchWord, status } = await setup();
  const originalLanguage = i18n.language;
  const { speak, cancel } = window.speechSynthesis;
  fireEvent.click(button);
  const cancellationCount = cancel.mock.calls.length;

  try {
    await act(async () => { await i18n.changeLanguage("pl"); });
    expect(button.textContent).toBe(i18n.t("WEBSITE.EXAMPLES.STOP_AUDIO_LOOP"));
    expect(status.textContent).toBe(i18n.t("RANDOM_REPEAT_WORDS.PLAYING"));
    expect(speak).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(cancellationCount);
    expect(fetchWord).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => { await i18n.changeLanguage(originalLanguage); });
  }
});

it("caches the full list, speaks both translations, pauses and advances without another request", async () => {
  const { button, fetchWord, unmount, container } = await setup();
  expect(fetchWord).toHaveBeenCalledTimes(1);
  expect(window.speechSynthesis.speak).not.toHaveBeenCalled();
  await act(async () => fireEvent.click(button));
  expect(container.querySelector('[data-word="source"]').textContent).toBe("Haus");
  expect(fetchWord.mock.calls[0][0]).toBe("2");
  expect(JSON.parse(localStorage.getItem("random-repeat-words:2"))).toHaveLength(2);
  expect(window.speechSynthesis.speak.mock.calls[0][0].text).toBe("Haus");
  await act(async () => vi.advanceTimersByTime(10000));
  expect(fetchWord).toHaveBeenCalledTimes(1);
  await act(async () => window.speechSynthesis.speak.mock.calls[0][0].onend());
  expect(window.speechSynthesis.speak.mock.calls[1][0].text).toBe("house");
  expect(fetchWord).toHaveBeenCalledTimes(1);
  await act(async () => window.speechSynthesis.speak.mock.calls[1][0].onend());
  await act(async () => vi.advanceTimersByTime(999));
  expect(fetchWord).toHaveBeenCalledTimes(1);
  await act(async () => vi.advanceTimersByTime(1));
  expect(fetchWord).toHaveBeenCalledTimes(1);
  expect(container.querySelector('[data-word="source"]').textContent).toBe("Katze");
  await act(async () => fireEvent.click(button));
  await act(async () => window.speechSynthesis.speak.mock.calls[2][0].onend());
  await act(async () => vi.advanceTimersByTime(2000));
  expect(fetchWord).toHaveBeenCalledTimes(1);
  await act(async () => fireEvent.click(button));
  await act(async () => window.speechSynthesis.speak.mock.calls[3][0].onend());
  await act(async () => window.speechSynthesis.speak.mock.calls[4][0].onend());
  unmount();
  await act(async () => vi.advanceTimersByTime(2000));
  expect(fetchWord).toHaveBeenCalledTimes(1);
});

it("refreshes on opening, reuses the list after stop/start, and refreshes on reopening", async () => {
  localStorage.setItem("random-repeat-words:2", JSON.stringify([
    { translations: [{ word: "Baum" }, { word: "tree" }] },
  ]));
  const fresh = [{ translations: [{ word: "Neu" }, { word: "new" }] }];
  const fetchWord = vi.fn().mockResolvedValue(fresh);
  const { button, container, unmount } = await setup(fetchWord);
  await act(async () => fireEvent.click(button));
  expect(fetchWord).toHaveBeenCalledTimes(1);
  expect(JSON.parse(localStorage.getItem("random-repeat-words:2"))).toEqual(fresh);
  expect(container.querySelector('[data-word="source"]').textContent).toBe("Neu");
  await act(async () => window.speechSynthesis.speak.mock.calls[0][0].onend());
  await act(async () => window.speechSynthesis.speak.mock.calls[1][0].onend());
  await act(async () => vi.advanceTimersByTime(1000));
  expect(window.speechSynthesis.speak.mock.calls[2][0].text).toBe("Neu");
  expect(fetchWord).toHaveBeenCalledTimes(1);
  await act(async () => fireEvent.click(button));
  const refreshed = [{ translations: [{ word: "Frisch" }, { word: "fresh" }] }];
  fetchWord.mockResolvedValue(refreshed);
  await act(async () => fireEvent.click(button));
  expect(fetchWord).toHaveBeenCalledTimes(1);
  expect(container.querySelector('[data-word="source"]').textContent).toBe("Neu");
  unmount();
  const reopened = await setup(fetchWord);
  expect(fetchWord).toHaveBeenCalledTimes(2);
  expect(JSON.parse(localStorage.getItem("random-repeat-words:2"))).toEqual(refreshed);
  expect(reopened.container.querySelector('[data-word="source"]').textContent).toBe("Frisch");
});

it("replaces malformed cached data with a fresh list", async () => {
  localStorage.setItem("random-repeat-words:2", "invalid JSON");
  const { button, fetchWord } = await setup();
  await act(async () => fireEvent.click(button));
  expect(fetchWord).toHaveBeenCalledTimes(1);
  expect(JSON.parse(localStorage.getItem("random-repeat-words:2"))).toHaveLength(2);
});

it("does not overlap slow requests and reports a failed request once", async () => {
  let reject;
  const fetchWord = vi.fn(() => new Promise((resolve, fail) => { reject = fail; }));
  const { button } = await setup(fetchWord);
  await act(async () => fireEvent.click(button));
  await act(async () => vi.advanceTimersByTime(3000));
  expect(fetchWord).toHaveBeenCalledTimes(1);
  await act(async () => reject(new Error("Failed")));
  expect(toast.error).toHaveBeenCalledWith(i18n.t("RANDOM_REPEAT_WORDS.LOAD_ERROR"));
  await act(async () => vi.advanceTimersByTime(2000));
  expect(fetchWord).toHaveBeenCalledTimes(1);
});

