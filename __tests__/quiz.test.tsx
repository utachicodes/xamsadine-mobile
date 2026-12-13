/**
 * Render tests for the Daily Quiz screen (app/(app)/quiz.tsx).
 * Convex hooks, router, language context and SafeAreaView are mocked
 * locally; no Convex client is constructed.
 */

import { render, screen } from "@testing-library/react-native";
import { useQuery } from "convex/react";
import QuizScreen from "../app/(app)/quiz";

jest.mock("convex/react", () => ({
  useQuery: jest.fn(),
  useMutation: jest.fn(() => jest.fn()),
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}));

jest.mock("react-native-safe-area-context", () => {
  const { View } = require("react-native");
  return { SafeAreaView: View };
});

jest.mock("../contexts/language", () => ({
  useLanguage: () => ({
    language: "en",
    setLanguage: jest.fn(),
    t: (loc: { en: string }) => loc.en,
  }),
}));

const useQueryMock = useQuery as unknown as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

describe("QuizScreen", () => {
  it("shows the empty state when there is no quiz today", () => {
    useQueryMock.mockReturnValue(null);

    render(<QuizScreen />);

    expect(screen.getByText("No quiz available today")).toBeTruthy();
    expect(screen.getByText("Check back tomorrow for a new question.")).toBeTruthy();
  });

  it("renders today's question and options when a quiz exists", () => {
    useQueryMock
      .mockReturnValueOnce({
        _id: "quiz1",
        category: "Prayer",
        date: new Date().setHours(0, 0, 0, 0),
        difficulty: "easy",
        question: "How many obligatory prayers are there each day?",
        options: ["Three", "Five", "Seven"],
        correctIndex: 1,
        explanation: "The five daily prayers.",
      })
      .mockReturnValueOnce(null);

    render(<QuizScreen />);

    expect(screen.getByText("How many obligatory prayers are there each day?")).toBeTruthy();
    expect(screen.getByText("Five")).toBeTruthy();
    expect(screen.getByText("Submit answer")).toBeTruthy();
  });

  it("on revisit, reveals the result from getTodaysAttempt, not the quiz doc", () => {
    useQueryMock
      .mockReturnValueOnce({
        _id: "quiz1",
        category: "Prayer",
        date: new Date().setHours(0, 0, 0, 0),
        difficulty: "easy",
        question: "How many obligatory prayers are there each day?",
        options: ["Three", "Five", "Seven"],
        // Decoy pre-answer values: the post-answer reveal must win.
        correctIndex: 0,
        explanation: "Decoy explanation from the quiz doc.",
      })
      .mockReturnValueOnce({
        _id: "attempt1",
        quizId: "quiz1",
        selectedIndex: 1,
        correct: true,
        xpEarned: 10,
        attemptedAt: new Date().setHours(0, 0, 0, 0),
        correctIndex: 1,
        explanation: "The five daily prayers.",
      });

    render(<QuizScreen />);

    expect(screen.getByText("Correct, mashaAllah!")).toBeTruthy();
    expect(screen.getByText("+10 XP")).toBeTruthy();
    expect(screen.getByText("The five daily prayers.")).toBeTruthy();
    expect(screen.queryByText("Decoy explanation from the quiz doc.")).toBeNull();
    expect(screen.queryByText("Submit answer")).toBeNull();
    // The correct pick ("Five") is marked: its row carries the primary
    // highlight, unlike the unmarked "Three" row.
    const rowClassName = (option: string) => {
      let node: typeof screen.getByText extends (...args: never[]) => infer R ? R | null : never = screen.getByText(option);
      while (node && !(node.props?.className as string | undefined)?.includes("rounded-2xl")) {
        node = node.parent;
      }
      return (node?.props?.className as string | undefined) ?? "";
    };
    expect(rowClassName("Five")).toContain("primary");
    expect(rowClassName("Three")).not.toContain("primary");
  });
});
