// Учебная модель блокчейна (только логика, без работы со страницей).
// Хеш считается функцией SHA-256 через встроенный в браузер Web Crypto API.

const encoder = new TextEncoder();

/** «Хеш предыдущего блока» для самого первого (генезис-) блока — 64 нуля */
export const GENESIS_PREV_HASH = '0'.repeat(64);

/** SHA-256 от строки в виде 64 шестнадцатеричных символов */
export async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Строка, от которой считается хеш блока: все поля, кроме самого хеша */
function blockContent(block) {
  return `${block.index}|${block.timestamp}|${block.data}|${block.prevHash}|${block.nonce}`;
}

export function calcHash(block) {
  return sha256(blockContent(block));
}

/** Удовлетворяет ли хеш сложности — начинается ли он с difficulty нулей */
export function meetsDifficulty(hash, difficulty) {
  return hash.startsWith('0'.repeat(difficulty));
}

/** Создаёт новый блок (ещё не смайненный) */
export function createBlock(index, data, prevHash) {
  return { index, timestamp: Date.now(), data, prevHash, nonce: 0, hash: '' };
}

/**
 * Пересчитывает цепочку начиная с блока from:
 * каждый блок получает хеш предыдущего, затем пересчитывается его собственный хеш.
 * Так изменение одного блока «протекает» во все следующие.
 */
export async function relink(blocks, from = 0) {
  for (let i = from; i < blocks.length; i++) {
    blocks[i].prevHash = i === 0 ? GENESIS_PREV_HASH : blocks[i - 1].hash;
    blocks[i].hash = await calcHash(blocks[i]);
  }
}

/**
 * Блок валиден, если он ссылается на актуальный хеш предыдущего блока
 * и его собственный хеш удовлетворяет сложности.
 */
export function isBlockValid(blocks, i, difficulty) {
  const expectedPrev = i === 0 ? GENESIS_PREV_HASH : blocks[i - 1].hash;
  return blocks[i].prevHash === expectedPrev && meetsDifficulty(blocks[i].hash, difficulty);
}

/**
 * Майнинг (Proof of Work): перебираем nonce = 0, 1, 2, …,
 * пока хеш блока не начнётся с нужного количества нулей.
 * Перебор идёт порциями; между ними браузер успевает обновить страницу,
 * а onProgress сообщает, сколько попыток уже сделано.
 */
export async function mineBlock(block, difficulty, onProgress) {
  const BATCH = 1000;
  let nonce = 0;

  for (;;) {
    for (let i = 0; i < BATCH; i++, nonce++) {
      const hash = await calcHash({ ...block, nonce });
      if (meetsDifficulty(hash, difficulty)) {
        return { nonce, hash, attempts: nonce + 1 };
      }
    }
    onProgress?.(nonce);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
