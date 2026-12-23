// Test tools of the profile page: gift codes and the reset of a whole game.
/** Turn this off for the final version: the page hides the tools, and the server refuses both commands. */
export const testTools = true;

/** What a code gives. With `once`, a player can only use it one time. */
                                                                                         
export const codes                       = {
  XYMOTABETA: { energy: 500 },
};
export const codeClaim = (code        ) => 'code:' + code;
export const cleanCode = (text         ) => String(text ?? '').replace(/\s/g, '').toUpperCase();
