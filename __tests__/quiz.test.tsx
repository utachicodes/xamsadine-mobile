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
});
