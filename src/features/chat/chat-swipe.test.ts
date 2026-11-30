import { CHAT_TABS, SWIPE_DISTANCE, claimsSwipe, swipeTab } from './chat-logic';

describe('swiping between the Chat filters', () => {
  it('goes All, Friends, Groups, Requests, Bots from left to right', () => {
    expect(CHAT_TABS.map((t) => t.key)).toEqual(['all', 'friends', 'groups', 'requests', 'bots']);
  });

  it('a long swipe to the left moves to the next filter', () => {
    expect(swipeTab('all', -SWIPE_DISTANCE, 0, 0)).toBe('friends');
    expect(swipeTab('friends', -120, 4, 0)).toBe('groups');
    expect(swipeTab('groups', -90, -10, 0)).toBe('requests');
  });

  it('a long swipe to the right moves back', () => {
    expect(swipeTab('groups', SWIPE_DISTANCE, 0, 0)).toBe('friends');
    expect(swipeTab('friends', 100, 8, 0)).toBe('all');
  });

  it('a short drag does nothing, a quick flick does', () => {
    expect(swipeTab('all', -20, 0, 0)).toBeNull();
    expect(swipeTab('all', -40, 0, 0.1)).toBeNull();
    expect(swipeTab('all', -30, 0, -0.8)).toBe('friends');
    expect(swipeTab('friends', 30, 0, 0.8)).toBe('all');
    // too short even for a flick: a nudge
    expect(swipeTab('all', -10, 0, -2)).toBeNull();
  });

  it('stops at the first and last filter instead of wrapping round', () => {
    expect(swipeTab('all', 200, 0, 0)).toBeNull();
    expect(swipeTab('bots', -200, 0, 0)).toBeNull();
  });

  it('a mostly vertical drag is a scroll, not a swipe', () => {
    expect(swipeTab('all', -80, 120, 0)).toBeNull();
    expect(swipeTab('all', -80, 60, 0)).toBeNull();
    expect(swipeTab('all', -90, 50, 0)).toBe('friends');
  });

  it('only takes over a touch that is clearly horizontal', () => {
    expect(claimsSwipe(20, 0)).toBe(true);
    expect(claimsSwipe(-20, 6)).toBe(true);
    expect(claimsSwipe(8, 0)).toBe(false); // not moved far enough yet
    expect(claimsSwipe(20, 20)).toBe(false); // diagonal: leave it to the list
    expect(claimsSwipe(5, 40)).toBe(false); // a scroll
  });
});
