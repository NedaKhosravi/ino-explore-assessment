import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { FeedList } from "@/features/explore/feed-list";
import { createInteractionCoordinator } from "@/features/explore";
import { largeFeed } from "../helpers/large-feed";
import { feedGeometry } from "../helpers/feed-geometry";
import { queryWrapper, scriptedRepository } from "../helpers/explore-driver";

let geometry: ReturnType<typeof feedGeometry> | undefined;
afterEach(() => geometry?.restore());

it.each([[390, 844, 36], [1280, 800, 36], [390, 844, 360], [1280, 800, 360]])(
  "bounds actual mounted cards at %ipx with %i viewport height and %i items", async (width, height, count) => {
    geometry = feedGeometry(width, height);
    const rows = await largeFeed(count);
    const view = render(<FeedList rows={rows} {...scriptedRepository()} coordinator={createInteractionCoordinator()} />,
      { wrapper: queryWrapper().Wrapper });
    await waitFor(() => expect(screen.getByTestId("explore-list")).toHaveAttribute("data-windowed", "true"));
    const seen = new Set<string>();
    let peak = 0;
    for (let top = 0; top < count * 1220 / (width >= 768 ? 2 : 1); top += 600) {
      geometry.scroll(top);
      const articles = screen.getAllByRole("article");
      peak = Math.max(peak, articles.length);
      expect(articles.length).toBeLessThanOrEqual(24);
      articles.forEach(article => seen.add(article.dataset.testid!));
    }
    expect(seen.size).toBe(count);
    console.info('Window DOM evidence', { width, height, count, peak, reached: seen.size });
    geometry.scroll(0);
    expect(screen.getByTestId("content-fixture-0")).toBeInTheDocument();
    view.unmount();
    expect(geometry.observers.size).toBe(0);
    expect(geometry.mediaListeners.size).toBe(0);
  }, 30000);
