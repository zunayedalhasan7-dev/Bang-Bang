export type BoardState = {
  numbers: number[]; // Length 25
  marked: boolean[]; // Length 25
};

export function generateRandomBoard(): number[] {
  const nums = Array.from({ length: 25 }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  return nums;
}

export function calculateBangs(marked: boolean[]): { count: number; completedIndices: Set<number> } {
  let count = 0;
  const completedIndices = new Set<number>();
  
  // Rows (5)
  for (let r = 0; r < 5; r++) {
    let rowComplete = true;
    for (let c = 0; c < 5; c++) {
      if (!marked[r * 5 + c]) {
        rowComplete = false;
        break;
      }
    }
    if (rowComplete) {
      count++;
      for (let c = 0; c < 5; c++) completedIndices.add(r * 5 + c);
    }
  }

  // Columns (5)
  for (let c = 0; c < 5; c++) {
    let colComplete = true;
    for (let r = 0; r < 5; r++) {
      if (!marked[r * 5 + c]) {
        colComplete = false;
        break;
      }
    }
    if (colComplete) {
      count++;
      for (let r = 0; r < 5; r++) completedIndices.add(r * 5 + c);
    }
  }
  
  return { count, completedIndices };
}

export function generateNumberSequence(): number[] {
  return generateRandomBoard(); // effectively shuffles 1-25
}
