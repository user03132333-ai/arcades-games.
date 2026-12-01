const SUITS = ["♠", "♥", "♦", "♣"];

const RANKS = [
  { value: 2, name: "2" },
  { value: 3, name: "3" },
  { value: 4, name: "4" },
  { value: 5, name: "5" },
  { value: 6, name: "6" },
  { value: 7, name: "7" },
  { value: 8, name: "8" },
  { value: 9, name: "9" },
  { value: 10, name: "10" },
  { value: 11, name: "В" },
  { value: 12, name: "Д" },
  { value: 13, name: "К" },
  { value: 14, name: "Т" }
];

// Создание колоды из 52 карт
function createDeck() {
  const deck = [];

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        suit: suit,
        value: rank.value,
        name: rank.name
      });
    }
  }

  return deck;
}

// Перемешивание колоды
function shuffleDeck(deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
}

// Сортировка карт на руке
function sortHand(hand) {
  const suitOrder = {
    "♠": 0,
    "♥": 1,
    "♦": 2,
    "♣": 3
  };

  hand.sort((a, b) => {
    if (a.suit !== b.suit) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }

    return a.value - b.value;
  });

  return hand;
}

// Создание новой игры
function createGame(playerCount = 2) {
  if (!Number.isInteger(playerCount) ||
      playerCount < 2 ||
      playerCount > 4) {
    throw new Error("Количество игроков должно быть от 2 до 4");
  }

  const deck = shuffleDeck(createDeck());

  const players = [];

  for (let i = 0; i < playerCount; i++) {
    players.push({
      id: i,
      name: i === 0 ? "Вы" : `Бот ${i}`,
      type: i === 0 ? "human" : "bot",
      hand: []
    });
  }

  // Раздаём каждому по 6 карт
  for (let card = 0; card < 6; card++) {
    for (const player of players) {
      player.hand.push(deck.shift());
    }
  }

  // Сортируем карты каждого игрока
  for (const player of players) {
    sortHand(player.hand);
  }

  // Последняя карта колоды определяет козырь
  const trumpCard = deck[deck.length - 1];
  const trumpSuit = trumpCard.suit;

  // Ищем игрока с младшим козырем
  let firstAttacker = 0;
  let lowestTrump = Infinity;

  for (const player of players) {
    for (const card of player.hand) {
      if (
        card.suit === trumpSuit &&
        card.value < lowestTrump
      ) {
        lowestTrump = card.value;
        firstAttacker = player.id;
      }
    }
  }

return {
  players,
  deck,
  trumpCard,
  trumpSuit,
  firstAttacker,

  // Состояние игрового стола
  table: [],
  attacker: firstAttacker,
  defender: (firstAttacker + 1) % playerCount,
  phase: "attack",
  finished: false
};
}

// Делаем функции доступными другим файлам
window.DurakCore = {
  createDeck,
  shuffleDeck,
  sortHand,
  createGame
};
