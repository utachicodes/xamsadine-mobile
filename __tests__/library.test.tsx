/**
 * Render tests for the Library screen (app/(app)/library.tsx).
 * usePaginatedQuery, router, language context and SafeAreaView are mocked
 * locally, following the quiz-test patterns; no Convex client is constructed.
 */

import { fireEvent, render, screen } from "@testing-library/react-native";
import { usePaginatedQuery } from "convex/react";
import LibraryScreen from "../app/(app)/library";

jest.mock("convex/react", () => ({
  usePaginatedQuery: jest.fn(),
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

const usePaginatedQueryMock = usePaginatedQuery as unknown as jest.Mock;

// listPage summaries (web #125): no fileUrl/downloads fields.
const book = (overrides: Record<string, unknown> = {}) => ({
  _id: "book1",
  _creationTime: 1,
  title: "Sahih Muslim",
  author: "Imam Muslim",
  description: "A canonical hadith collection.",
  category: "Hadith",
  language: "en",
  format: "pdf",
  coverUrl: undefined,
  pages: 1200,
  featured: false,
  premium: false,
  updatedAt: 1,
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe("LibraryScreen", () => {
  it("requests the first page via listPage with initialNumItems 50", () => {
    const loadMore = jest.fn();
    usePaginatedQueryMock.mockReturnValue({
      results: [book()],
      isLoading: false,
      status: "CanLoadMore",
      loadMore,
    });

    render(<LibraryScreen />);

    expect(usePaginatedQueryMock).toHaveBeenCalledTimes(1);
    const [, args, opts] = usePaginatedQueryMock.mock.calls[0];
    expect(args).toEqual({});
    expect(opts).toEqual({ initialNumItems: 50 });
    expect(screen.getByText("Sahih Muslim")).toBeTruthy();
    expect(screen.getByText("Imam Muslim")).toBeTruthy();
  });

  it("calls loadMore(50) when the load-more button is pressed", () => {
    const loadMore = jest.fn();
    usePaginatedQueryMock.mockReturnValue({
      results: [book()],
      isLoading: false,
      status: "CanLoadMore",
      loadMore,
    });

    render(<LibraryScreen />);
    fireEvent.press(screen.getByText("Load more"));

    expect(loadMore).toHaveBeenCalledTimes(1);
    expect(loadMore).toHaveBeenCalledWith(50);
  });

  it("shows the spinner and no books while the first page loads", () => {
    usePaginatedQueryMock.mockReturnValue({
      results: [],
      isLoading: true,
      status: "LoadingFirstPage",
      loadMore: jest.fn(),
    });

    render(<LibraryScreen />);

    expect(screen.queryByText("Sahih Muslim")).toBeNull();
    expect(screen.queryByText("Load more")).toBeNull();
  });

  it("shows the empty state and no load-more when the catalog is exhausted", () => {
    usePaginatedQueryMock.mockReturnValue({
      results: [],
      isLoading: false,
      status: "Exhausted",
      loadMore: jest.fn(),
    });

    render(<LibraryScreen />);

    expect(screen.getByText("No books found.")).toBeTruthy();
    expect(screen.queryByText("Load more")).toBeNull();
  });
});
