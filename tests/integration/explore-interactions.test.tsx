import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ExploreFeed, createInteractionCoordinator } from "@/features/explore";
import { feedKey, defaultCriteria, type FeedData } from "@/features/explore/types";
import { executeAction } from "@/features/explore/action-transaction";
import { pages, queryWrapper, scriptedRepository } from "../helpers/explore-driver";

async function setup() {
  const { first, second } = await pages();
  const driver = scriptedRepository();
  const wrapper = queryWrapper();
  const coordinator = createInteractionCoordinator();
  const view = render(<ExploreFeed repository={driver.repository} coordinator={coordinator} />, { wrapper: wrapper.Wrapper });
  await waitFor(() => expect(driver.reads).toHaveLength(1));
  await act(async () => driver.reads[0].result.resolve(first));
  await screen.findByTestId(`content-${first.items[0].id}`);
  return { ...driver, ...wrapper, coordinator, view, first, second };
}

it.each(["like", "save"] as const)("%s updates immediately, blocks repeats and reconciles authoritative counts", async action => {
  const ctx = await setup();
  const item = ctx.first.items[0];
  const initial = action === "like" ? item.isLiked : item.isSaved;
  const count = action === "like" ? item.likeCount : item.saveCount;
  const calls = action === "like" ? ctx.likes : ctx.saves;
  const button = screen.getByTestId(`${action}-${item.id}`);
  act(() => { fireEvent.click(button); fireEvent.click(button); });
  await waitFor(() => expect(calls).toHaveLength(1));
  expect(button).toHaveAttribute("aria-pressed", String(!initial));
  expect(button).toHaveTextContent(String(count + (initial ? -1 : 1)));
  expect(button).toBeDisabled();
  expect(screen.getByTestId(`${action === "like" ? "save" : "like"}-${item.id}`)).toBeEnabled();
  await act(async () => {
    if (action === "like") ctx.likes[0].result.resolve({ contentId: item.id, isLiked: !initial, likeCount: 777 });
    else ctx.saves[0].result.resolve({ contentId: item.id, isSaved: !initial, saveCount: 777 });
  });
  await waitFor(() => expect(button).toBeEnabled());
  expect(button).toHaveTextContent("777");
  fireEvent.click(button);
  await waitFor(() => expect(calls).toHaveLength(2));
  await act(async () => {
    if (action === "like") ctx.likes[1].result.resolve({ contentId: item.id, isLiked: initial, likeCount: count });
    else ctx.saves[1].result.resolve({ contentId: item.id, isSaved: initial, saveCount: count });
  });
  await waitFor(() => expect(button).toHaveAttribute("aria-pressed", String(initial)));
  expect(button).toHaveTextContent(String(count));
});

it("rejects a stale pre-mutation read even when the transport resolves after success", async () => {
  const ctx = await setup();
  const item = ctx.first.items[0];
  let reading!: Promise<void>;
  act(() => { reading = ctx.client.refetchQueries({ queryKey: feedKey(defaultCriteria) }); });
  await waitFor(() => expect(ctx.reads).toHaveLength(2));
  fireEvent.click(screen.getByTestId(`like-${item.id}`));
  await waitFor(() => expect(ctx.likes).toHaveLength(1));
  expect(ctx.reads[1].request.signal?.aborted).toBe(true);
  await act(async () => ctx.likes[0].result.resolve({ contentId: item.id, isLiked: !item.isLiked, likeCount: 900 }));
  await act(async () => ctx.reads[1].result.resolve(ctx.first));
  await act(async () => { await reading; });
  // A cancelled active refetch may resume; it must read the authoritative post-mutation state.
  if (ctx.reads[2]) await act(async () => ctx.reads[2].result.resolve({ ...ctx.first,
    items: ctx.first.items.map(current => current.id === item.id ? { ...current, isLiked: !item.isLiked, likeCount: 900 } : current) }));
  await waitFor(() => expect(screen.getByTestId(`like-${item.id}`)).toHaveTextContent("900"));
});

it("resumes a new criteria read cancelled by a second overlapping mutation exactly once", async () => {
  const ctx = await setup();
  const item = ctx.first.items[0];
  fireEvent.click(screen.getByTestId(`like-${item.id}`));
  await waitFor(() => expect(ctx.likes).toHaveLength(1));
  ctx.view.rerender(<ExploreFeed repository={ctx.repository} coordinator={ctx.coordinator}
    criteria={{ query: "new", category: null }} />);
  await waitFor(() => expect(ctx.coordinator.waiterCount).toBe(1));
  const other = ctx.first.items[1];
  const release = ctx.coordinator.acquire(`${other.id}:save`)!;
  const saving = executeAction({ repository: ctx.repository, coordinator: ctx.coordinator }, ctx.client, other.id, "save", release);
  await waitFor(() => expect(ctx.saves).toHaveLength(1));
  await waitFor(() => expect(ctx.coordinator.waiterCount).toBe(0));
  await act(async () => ctx.likes[0].result.resolve({ contentId: item.id, isLiked: !item.isLiked, likeCount: 77 }));
  expect(ctx.reads).toHaveLength(1);
  await act(async () => {
    ctx.saves[0].result.resolve({ contentId: other.id, isSaved: !other.isSaved, saveCount: 22 });
    await saving;
  });
  await waitFor(() => expect(ctx.reads).toHaveLength(2));
  expect(ctx.reads[1].request.query).toBe("new");
  await act(async () => ctx.reads[1].result.resolve({ ...ctx.first, items: [other], nextCursor: null }));
  await screen.findByTestId(`content-${other.id}`);
  expect(ctx.reads.filter(read => read.request.query === "new")).toHaveLength(1);
});

it("reissues a response when revision changed even if read cancellation was ineffective", async () => {
  const ctx = await setup();
  vi.spyOn(ctx.client, "cancelQueries").mockResolvedValue();
  const item = ctx.first.items[0];
  let reading!: Promise<void>;
  act(() => { reading = ctx.client.refetchQueries({ queryKey: feedKey(defaultCriteria) }); });
  await waitFor(() => expect(ctx.reads).toHaveLength(2));
  fireEvent.click(screen.getByTestId(`like-${item.id}`));
  await waitFor(() => expect(ctx.likes).toHaveLength(1));
  await act(async () => ctx.likes[0].result.resolve({ contentId: item.id, isLiked: !item.isLiked, likeCount: 42 }));
  await act(async () => ctx.reads[1].result.resolve(ctx.first));
  await waitFor(() => expect(ctx.reads).toHaveLength(3));
  const latest = { ...ctx.first, items: ctx.first.items.map(current => current.id === item.id
    ? { ...current, isLiked: !item.isLiked, likeCount: 42 } : current) };
  await act(async () => { ctx.reads[2].result.resolve(latest); await reading; });
  expect(screen.getByTestId(`like-${item.id}`)).toHaveTextContent("42");
});

it("releases guards after setup failure and after an unmounted mutation settles", async () => {
  const ctx = await setup();
  const item = ctx.first.items[0];
  vi.spyOn(ctx.client, "cancelQueries").mockRejectedValueOnce(new Error("setup failed"));
  fireEvent.click(screen.getByTestId(`like-${item.id}`));
  await screen.findByTestId(`like-error-${item.id}`);
  expect(ctx.coordinator.pending).toBe(false);
  expect(ctx.likes).toHaveLength(0);
  fireEvent.click(screen.getByTestId(`like-${item.id}`));
  await waitFor(() => expect(ctx.likes).toHaveLength(1));
  ctx.view.unmount();
  await act(async () => ctx.likes[0].result.reject(new Error("late failure")));
  expect(ctx.coordinator.pending).toBe(false);
  expect(ctx.coordinator.waiterCount).toBe(0);
});

it.each(["like", "save"] as const)("%s rolls back only its fields and focused Retry hands focus to the feed", async action => {
  const ctx = await setup();
  const item = ctx.first.items[0];
  const initial = action === "like" ? item.isLiked : item.isSaved;
  const count = action === "like" ? item.likeCount : item.saveCount;
  const calls = action === "like" ? ctx.likes : ctx.saves;
  const button = screen.getByTestId(`${action}-${item.id}`);
  fireEvent.click(button);
  await waitFor(() => expect(calls).toHaveLength(1));
  await act(async () => calls[0].result.reject(new Error("offline")));
  const retry = await screen.findByTestId(`${action}-retry-${item.id}`);
  expect(button).toHaveAttribute("aria-pressed", String(initial));
  expect(button).toHaveTextContent(String(count));
  expect(screen.getByTestId(`${action}-error-${item.id}`)).toHaveAttribute("role", "alert");
  retry.focus();
  fireEvent.click(retry);
  await waitFor(() => expect(calls).toHaveLength(2));
  await act(async () => {
    if (action === "like") ctx.likes[1].result.resolve({ contentId: item.id, isLiked: !initial, likeCount: 123 });
    else ctx.saves[1].result.resolve({ contentId: item.id, isSaved: !initial, saveCount: 123 });
  });
  await waitFor(() => expect(screen.getByTestId("explore-feed")).toHaveFocus());
  expect(button).toHaveTextContent("123");
});

it.each([true, false])("preserves successful Save when Like fails (success first: %s)", async successFirst => {
  const ctx = await setup();
  const item = ctx.first.items[0];
  fireEvent.click(screen.getByTestId(`like-${item.id}`));
  fireEvent.click(screen.getByTestId(`save-${item.id}`));
  await waitFor(() => { expect(ctx.likes).toHaveLength(1); expect(ctx.saves).toHaveLength(1); });
  const succeed = async () => act(async () => ctx.saves[0].result.resolve({ contentId: item.id, isSaved: !item.isSaved, saveCount: 88 }));
  const fail = async () => act(async () => ctx.likes[0].result.reject(new Error("offline")));
  if (successFirst) { await succeed(); await fail(); } else { await fail(); await succeed(); }
  await screen.findByTestId(`like-error-${item.id}`);
  await waitFor(() => expect(screen.getByTestId(`save-${item.id}`)).toHaveTextContent("88"));
  expect(screen.getByTestId(`like-${item.id}`)).toHaveAttribute("aria-pressed", String(item.isLiked));
  expect(ctx.coordinator.pending).toBe(false);
});

it("patches all cached criteria and never recreates an evicted cache on rollback", async () => {
  const ctx = await setup();
  const item = ctx.first.items[0];
  const otherKey = feedKey({ query: "linen", category: "fashion" });
  ctx.client.setQueryData<FeedData>(otherKey, { pages: [ctx.first], pageParams: [null] });
  fireEvent.click(screen.getByTestId(`like-${item.id}`));
  await waitFor(() => expect(ctx.likes).toHaveLength(1));
  expect(ctx.client.getQueryData<FeedData>(otherKey)?.pages[0].items[0].isLiked).toBe(!item.isLiked);
  ctx.client.removeQueries({ queryKey: otherKey, exact: true });
  await act(async () => ctx.likes[0].result.reject(new Error("offline")));
  await screen.findByTestId(`like-error-${item.id}`);
  expect(ctx.client.getQueryData(otherKey)).toBeUndefined();
  expect(ctx.client.getQueryData<FeedData>(feedKey(defaultCriteria))?.pages[0].items[0].isLiked).toBe(item.isLiked);
});

it.each([true, false])("preserves another item's Like success when Save fails (success first: %s)", async successFirst => {
  const ctx = await setup();
  const liked = ctx.first.items[0];
  const saved = ctx.first.items[1];
  fireEvent.click(screen.getByTestId(`like-${liked.id}`));
  fireEvent.click(screen.getByTestId(`save-${saved.id}`));
  await waitFor(() => { expect(ctx.likes).toHaveLength(1); expect(ctx.saves).toHaveLength(1); });
  const succeed = async () => act(async () => ctx.likes[0].result.resolve({ contentId: liked.id, isLiked: !liked.isLiked, likeCount: 99 }));
  const fail = async () => act(async () => ctx.saves[0].result.reject(new Error("offline")));
  if (successFirst) { await succeed(); await fail(); } else { await fail(); await succeed(); }
  await screen.findByTestId(`save-error-${saved.id}`);
  await waitFor(() => expect(screen.getByTestId(`like-${liked.id}`)).toHaveTextContent("99"));
  expect(screen.getByTestId(`save-${saved.id}`)).toHaveTextContent(String(saved.saveCount));
});

it("keeps zero-count optimism and failed rollback consistent", async () => {
  const ctx = await setup();
  const item = ctx.first.items[0];
  act(() => ctx.client.setQueryData<FeedData>(feedKey(defaultCriteria), data => data ? { ...data,
    pages: data.pages.map(page => ({ ...page, items: page.items.map(current => current.id === item.id
      ? { ...current, isLiked: false, likeCount: 0 } : current) })) } : data));
  await waitFor(() => expect(screen.getByTestId(`like-${item.id}`)).toHaveTextContent("0"));
  fireEvent.click(screen.getByTestId(`like-${item.id}`));
  await waitFor(() => expect(ctx.likes).toHaveLength(1));
  expect(screen.getByTestId(`like-${item.id}`)).toHaveTextContent("1");
  await act(async () => ctx.likes[0].result.reject(new Error("offline")));
  await screen.findByTestId(`like-error-${item.id}`);
  expect(screen.getByTestId(`like-${item.id}`)).toHaveTextContent("0");
});
