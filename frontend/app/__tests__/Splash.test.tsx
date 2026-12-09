import React from "react";
import { act, render } from "@testing-library/react-native";
import { useAuthStore } from "../../stores/auth-store";
import PlaceholderScreen from "../../components/PlaceholderScreen";
import SplashScreen from "../index";

jest.mock("expo-router", () => {
  const ReactRuntime = require("react") as typeof React;
  const Native = require("react-native") as typeof import("react-native");
  return {
    Redirect: ({ href }: { href: string }) => ReactRuntime.createElement(Native.Text, { testID: "splash-redirect" }, href),
    useRouter: () => ({ replace: jest.fn() })
  };
});

describe("SplashScreen", () => {
  it("renders the Wishora brand", () => {
    const screen = render(<PlaceholderScreen title="Wishora" />);
    expect(screen.getByText("Wishora")).toBeTruthy();
  });

  it("shows the wordmark and tagline until four seconds have elapsed", () => {
    jest.useFakeTimers();
    useAuthStore.setState({
      accessToken: null,
      email: null,
      isHydrated: true,
      hydrationError: null
    });

    const screen = render(<SplashScreen />);
    expect(screen.getByText("wishora")).toBeTruthy();
    expect(screen.getByText("Some wishes are meant to be shared")).toBeTruthy();
    expect(screen.queryByTestId("splash-redirect")).toBeNull();

    act(() => jest.advanceTimersByTime(3999));
    expect(screen.queryByTestId("splash-redirect")).toBeNull();

    act(() => jest.advanceTimersByTime(1));
    expect(screen.getByTestId("splash-redirect").props.children).toBe("/auth");
    jest.useRealTimers();
  });
});
