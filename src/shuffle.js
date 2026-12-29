'use strict';

// 每张牌接受同样的四组评分。均值只决定排序，不直接映射为牌号。
function shuffleDeck() {
  const size = 78;
  const rounds = 4;
  const values = new Uint32Array(size * (rounds + 1));
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      crypto.getRandomValues(values);
    } catch (error) {
      throw new Error('无法获取系统随机数，请重新打开小工具后再试。');
    }

    const ranked = Array.from({length: size}, (_, index) => {
      let sum = 0;
      for (let r = 0; r < rounds; r++) sum += values[r * size + index];
      return {index, score: sum / rounds};
    });
    ranked.sort((a, b) => a.score - b.score);

    // 同分就整轮重采样，避免原始牌序参与破同分。第五组单独决定正逆位。
    if (ranked.some((card, i) => i > 0 && card.score === ranked[i - 1].score)) continue;
    return ranked.map(({index}) => ({
      index,
      reversed: (values[rounds * size + index] & 1) === 1
    }));
  }
  throw new Error('系统随机数连续出现异常，请稍后重试。');
}
