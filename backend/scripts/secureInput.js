export const readHidden = (prompt) => {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== 'function' || !process.stdout.isTTY) {
    return Promise.reject(new Error('Run this command from an interactive terminal so passwords can be entered without echo.'));
  }

  return new Promise((resolve, reject) => {
    let value = '';
    let inEscapeSequence = false;
    process.stdout.write(prompt);
    input.setEncoding('utf8');
    input.setRawMode(true);
    input.resume();

    const cleanup = () => {
      input.off('data', onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write('\n');
    };

    const onData = (chunk) => {
      for (const character of chunk) {
        if (inEscapeSequence) {
          if (character === '[' || character === 'O') continue;
          if (character >= '@' && character <= '~') inEscapeSequence = false;
          continue;
        }
        if (character === '\u001b') { inEscapeSequence = true; continue; }
        if (character === '\u0003' || character === '\u0004') {
          cleanup();
          reject(new Error('Password entry cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = [...value].slice(0, -1).join('');
          continue;
        }
        if (character >= ' ') value += character;
      }
    };

    input.on('data', onData);
  });
};

export const promptPassword = async (label) => {
  const password = await readHidden(`${label} password (minimum 12 characters; input hidden): `);
  const confirmation = await readHidden(`Confirm ${label} password (input hidden): `);
  if (password !== confirmation) throw new Error(`${label} password entries did not match.`);
  if ([...password].length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error(`${label} password must be at least 12 characters and no more than 72 UTF-8 bytes.`);
  }
  return password;
};
