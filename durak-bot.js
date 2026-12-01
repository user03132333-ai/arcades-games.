const BOT_ROLES = {
  cautious: {
    id: "cautious",
    name: "Осторожный",
    description: "Экономит сильные карты и козыри"
  },
  aggressive: {
    id: "aggressive",
    name: "Агрессивный",
    description: "Давит на соперника и старается активно атаковать"
  },
  strategist: {
    id: "strategist",
    name: "Стратег",
    description: "Выбирает ходы с расчётом на следующие раунды"
  },
  chaotic: {
    id: "chaotic",
    name: "Хаотичный",
    description: "Непредсказуем, но играет по правилам"
  }
};

const BOT_ROLE_KEYS = Object.keys(BOT_ROLES);

// Вспомогательные функции
function randomItem(items) {
  if (!items.length) return null;
  return items[Math.floor(Math.random() * items.length)];
}

function shuffled(items) {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function isTrump(card, game) {
  return card.suit === game.trumpSuit;
}

function cardCost(card, game) {
  // Чем выше стоимость, тем нежелательнее расходовать карту
  return card.value + (isTrump(card, game) ? 16 : 0);
}

function tableValues(game) {
  return game.table.flatMap(pair => [
    pair.attack?.value,
    pair.defense?.value
  ]).filter(value => value !== undefined && value !== null);
}

function uncoveredAttacks(game) {
  return game.table
    .map((pair, index) => ({ pair, index }))
    .filter(item => !item.pair.defense);
}

// Назначаем ботам роли без повторений
function assignRoles(game) {
  const botPlayers = game.players.filter(player => player.type === "bot");
  const roles = shuffled(BOT_ROLE_KEYS);

  botPlayers.forEach((player, index) => {
    const role = BOT_ROLES[roles[index % roles.length]];

    player.botRole = role.id;
    player.botRoleName = role.name;
    player.name = `${role.name}`;
  });

  return botPlayers;
}

// Возвращает роль бота
function getRole(player) {
  return BOT_ROLES[player.botRole] || BOT_ROLES.strategist;
}

// Выбор атаки
function chooseAttack(game, playerId) {
  const player = game.players[playerId];
  if (!player || player.type !== "bot") return null;

  if (playerId !== game.attacker) return null;
  if (!["attack", "toss"].includes(game.phase)) return null;

  const hand = player.hand;
  if (!hand.length) return null;

  const values = tableValues(game);
  const limit = DurakCore.getAttackLimit
    ? DurakCore.getAttackLimit(game)
    : Math.min(6, game.defenderStartCount || 6);

  if (game.table.length >= limit) return null;

  const candidates = hand
    .map((card, index) => ({ card, index }))
    .filter(item => {
      if (!game.table.length) return game.phase === "attack";
      return values.includes(item.card.value);
    });

  if (!candidates.length) return null;

  const role = getRole(player);

  if (role.id === "chaotic") {
    return randomItem(candidates);
  }

  candidates.sort((a, b) => {
    let scoreA = cardCost(a.card, game);
    let scoreB = cardCost(b.card, game);

    if (role.id === "aggressive") {
      // Агрессивный чаще расходует высокие карты,
      // но старается не тратить козыри без необходимости
      scoreA -= a.card.value * 0.65;
      scoreB -= b.card.value * 0.65;
    }

    if (role.id === "strategist") {
      // Предпочитает низкие карты, особенно некозырные
      scoreA += isTrump(a.card, game) ? 10 : 0;
      scoreB += isTrump(b.card, game) ? 10 : 0;
    }

    return scoreA - scoreB;
  });

  if (role.id === "aggressive" && candidates.length > 1) {
    // Иногда агрессивный бот выбирает не самый очевидный ход
    if (Math.random() < 0.25) {
      return candidates[Math.floor(Math.random() * Math.min(2, candidates.length))];
    }
  }

  return candidates[0];
}

// Выбор карты для защиты
function chooseDefense(game, playerId, attackIndex = null) {
  const player = game.players[playerId];
  if (!player || player.type !== "bot") return null;
  if (playerId !== game.defender) return null;
  if (game.phase !== "defend") return null;

  const attacks = uncoveredAttacks(game);
  const target =
QName AI: WHOIS Search & Domainname Search Tools
QName AI: WHOIS Search & Domainname Search Tools
qname.ai


attackIndex === null
    ? attacks[0]
    : attacks.find(item => item.index === attackIndex);

  if (!target) return null;

  const attackCard = target.pair.attack;

  const candidates = player.hand
    .map((card, index) => ({ card, index }))
    .filter(item => DurakCore.canBeat(
      attackCard,
      item.card,
      game.trumpSuit
    ));

  const role = getRole(player);

  // Хаотичный иногда забирает карты даже при возможности защиты
  if (role.id === "chaotic" && Math.random() < 0.30) {
    return { action: "take" };
  }

  if (!candidates.length) {
    return { action: "take" };
  }

  candidates.sort((a, b) => cardCost(a.card, game) - cardCost(b.card, game));

  const cheapest = candidates[0];

  if (role.id === "cautious") {
    // Осторожный может предпочесть взять карты,
    // если защита требует расходовать слишком ценный ресурс
    const tableLoad = game.table.reduce((sum, pair) => {
      return sum + cardCost(pair.attack, game) +
        (pair.defense ? cardCost(pair.defense, game) : 0);
    }, 0);

    if (cardCost(cheapest.card, game) > 25 && tableLoad < 20) {
      return { action: "take" };
    }

    return { action: "defend", cardIndex: cheapest.index };
  }

  if (role.id === "aggressive") {
    // Агрессивный предпочитает отбиваться
    return { action: "defend", cardIndex: cheapest.index };
  }

  if (role.id === "strategist") {
    const trumpsInHand = player.hand.filter(card => isTrump(card, game)).length;

    // Стратег неохотно расходует козыри,
    // если можно пережить раунд с меньшими потерями
    if (isTrump(cheapest.card, game) && trumpsInHand <= 1) {
      return { action: "take" };
    }

    return { action: "defend", cardIndex: cheapest.index };
  }

  return { action: "defend", cardIndex: cheapest.index };
}

// Решение подкинуть карту или завершить атаку
function chooseToss(game, playerId) {
  const player = game.players[playerId];
  if (!player || player.type !== "bot") return null;
  if (playerId === game.defender) return null;
  if (game.phase !== "toss") return null;

  const limit = DurakCore.getAttackLimit
    ? DurakCore.getAttackLimit(game)
    : Math.min(6, game.defenderStartCount || 6);

  if (game.table.length >= limit) {
    return { action: "beat" };
  }

  const values = tableValues(game);

  const candidates = player.hand
    .map((card, index) => ({ card, index }))
    .filter(item => values.includes(item.card.value));

  const role = getRole(player);

  if (role.id === "chaotic") {
    if (candidates.length && Math.random() < 0.60) {
      return { action: "toss", ...randomItem(candidates) };
    }
    return { action: "beat" };
  }

  if (!candidates.length) {
    return { action: "beat" };
  }

  candidates.sort((a, b) => cardCost(a.card, game) - cardCost(b.card, game));

  if (role.id === "cautious") {
    // Осторожный подкидывает только дешёвые карты
    if (cardCost(candidates[0].card, game) <= 8) {
      return { action: "toss", ...candidates[0] };
    }

    return { action: "beat" };
  }

  if (role.id === "aggressive") {
    // Агрессивный чаще подкидывает, чтобы увеличить давление
    if (Math.random() < 0.80) {
      return { action: "toss", ...randomItem(candidates) };
    }
    return { action: "beat" };
  }

  // Стратег подкидывает только если это не слишком дорого
  if (cardCost(candidates[0].card, game) <= 12) {
    return { action: "toss", ...candidates[0] };
  }

  return { action: "beat" };
}

// Оценка: боту выгоднее забрать карты или продолжать защищаться?
function shouldTake(game, playerId) {
  const player = game.players[playerId];
  if (!player || player.type !== "bot") return false;
  if (playerId !== game.defender) return false;

  const role = getRole(player);
  const uncovered = uncoveredAttacks(game);

  if (!uncovered.length) return false;

  const allDefenseChoices = uncovered.map(item => {
    const options = player.hand
      .map((card, index) => ({ card, index }))
      .filter(option => DurakCore.canBeat(
        item.pair.attack,
        option.card,
        game.trumpSuit
      ))
      .sort((a, b) => cardCost(a.card,


game) - cardCost(b.card, game));

    return options[0] || null;
  });

  const hasImpossibleDefense = allDefenseChoices.some(choice => !choice);

  if (hasImpossibleDefense) return true;

  const expensiveDefense = allDefenseChoices.reduce(
    (sum, choice) => sum + cardCost(choice.card, game),
    0
  );

  if (role.id === "chaotic") {
    return Math.random() < 0.35;
  }

  if (role.id === "aggressive") {
    return false;
  }

  if (role.id === "cautious") {
    return expensiveDefense > 28;
  }

  // Стратег учитывает количество карт на руке
  return expensiveDefense > 35 && player.hand.length <= 3;
}

// Доступ к модулю ботов
window.DurakBots = {
  roles: BOT_ROLES,
  assignRoles,
  getRole,
  chooseAttack,
  chooseDefense,
  chooseToss,
  shouldTake
};
