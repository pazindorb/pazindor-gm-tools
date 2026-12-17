export function nimbleConfig() {
  PGT.rollOptions = rollOptions();
  PGT.restOptions = restOptions();
  PGT.onRollRequest = rollRequest;
  PGT.onRestRequest = restRequest;
  PGT.requestFields = requestFields();
  PGT.conditions = conditions();
  PGT.conditionRollKeys = conditionRollKeys();
  PGT.applyCondition = applyCondition;
  PGT.adventurersConfig = adventurersRegisterConfig();
  PGT.extractActorFromMessage = extractActorFromMessage;
  PGT.pcActorTypes = ["character"];
  PGT.systemId = "nimble";
}

//==================================
//      REST AND ROLL REQUEST      =
//==================================
function rollOptions() {
  const options = {
    "NIMBLE.ABILITY": {},
    "NIMBLE.SAVE": {},
    "NIMBLE.SKILL": {}
  };

  for (const [key, ability] of Object.entries(CONFIG.NIMBLE.abilities)) {
    options["NIMBLE.ABILITY"][`${key}.ability`] = game.i18n.localize(ability.label);
  }
  for (const [key, save] of Object.entries(CONFIG.NIMBLE.savingThrows)) {
    options["NIMBLE.SAVE"][`${key}.save`] = game.i18n.localize(save);
  }
  for (const [key, skill] of Object.entries(CONFIG.NIMBLE.skills)) {
    options["NIMBLE.SKILL"][`${key}.skill`] = game.i18n.localize(skill);
  }

  return options;
}

function restOptions() {
  const options = {};
  for (const [key, label] of Object.entries(CONFIG.NIMBLE.restTypes)) {
    options[key] = game.i18n.localize(label);
  }
  return options;
}

function restRequest(actor, selected) {
  if (!Object.hasOwn(CONFIG.NIMBLE.restTypes, selected)) return null;
  return actor.triggerRest({restType: selected === "safeRest" ? "safe" : "field"});
}

async function rollRequest(actor, selected, options={}) {
  const [key, type] = selected.split(".");
  const rollOptions = {
    dc: toOptionalNumber(options.rollDC),
    visibilityMode: options.rollMode || undefined
  };

  let message;
  switch (type) {
    case "ability":
      if (!Object.hasOwn(CONFIG.NIMBLE.abilities, key)) return null;
      message = await actor.rollAbilityCheckToChat(key, rollOptions);
      break;
    case "save":
      if (!Object.hasOwn(CONFIG.NIMBLE.savingThrows, key)) return null;
      message = await actor.rollSavingThrowToChat(key, rollOptions);
      break;
    case "skill":
      if (!Object.hasOwn(CONFIG.NIMBLE.skills, key) || typeof actor.rollSkillCheckToChat !== "function") return null;
      message = await actor.rollSkillCheckToChat(key, rollOptions);
      break;
    default:
      return null;
  }

  return message?.rolls?.[0] ?? null;
}

function toOptionalNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function requestFields() {
  return {
    roll: {
      rollMode: {
        element: "select",
        type: "string",
        options: CONFIG.ChatMessage.modes,
        label: "PGT.REQUEST.ROLL_MODE"
      }
    }
  };
}

function extractActorFromMessage(message) {
  if (message.speakerActor) return message.speakerActor;
  const actorUuid = message?.system?.actorUuid;
  if (actorUuid) return fromUuidSync(actorUuid);
  return null;
}

//==================================
//        CONDITION MANAGER        =
//==================================
function conditions() {
  return Object.keys(CONFIG.NIMBLE.conditions)
    .map(conditionId => game.nimble.conditions.get(conditionId))
    .filter(condition => condition)
    .map(condition => ({
      ...condition,
      name: game.i18n.localize(condition.name),
      isCondition: true
    }));
}

function conditionRollKeys() {
  const keys = {};
  for (const [key, save] of Object.entries(CONFIG.NIMBLE.savingThrows)) {
    keys[`${key}.save`] = game.i18n.localize(save);
  }
  return keys;
}

function applyCondition(actor, statusId) {
  if (!game.nimble.conditions.get(statusId)) return null;
  return actor.toggleStatusEffect(statusId, {active: true});
}

//==================================
//      ADVENTURERS REGISTER       =
//==================================
function adventurersRegisterConfig() {
  const abilityFields = [nameField()];
  const saveFields = [nameField()];
  const skillFields = [];

  for (const [key, ability] of Object.entries(CONFIG.NIMBLE.abilities)) {
    abilityFields.push({
      id: `${key}-check`,
      label: ability.label,
      short: game.i18n.localize(CONFIG.NIMBLE.abilityScoreAbbreviations[key]),
      type: "value",
      path: `system.abilities.${key}.mod`,
      rollKey: `${key}.ability`
    });
  }

  for (const [key, save] of Object.entries(CONFIG.NIMBLE.savingThrows)) {
    saveFields.push({
      id: `${key}-save`,
      label: save,
      short: game.i18n.localize(CONFIG.NIMBLE.savingThrowAbbreviations[key]),
      type: "value",
      path: `system.savingThrows.${key}.mod`,
      rollKey: `${key}.save`
    });
  }

  for (const [key, skill] of Object.entries(CONFIG.NIMBLE.skills)) {
    skillFields.push({
      id: `${key}-skill`,
      label: skill,
      type: "value",
      path: `system.skills.${key}.mod`,
      rollKey: `${key}.skill`
    });
  }

  return {
    tabs: [
      {
        id: "core",
        icon: "fa-solid fa-book",
        label: "PGT.ADVENTURERS.TAB.CORE",
        direction: "row",
        fields: [
          nameField(),
          {id: "health", icon: "fa-solid fa-heart", label: "PGT.ADVENTURERS.CORE.HEALTH", type: "current-max", pathCurrent: "system.attributes.hp.value", pathMax: "system.attributes.hp.max", editable: "numeric"},
          {id: "tempHealth", icon: "fa-solid fa-heart-circle-plus", label: "PGT.ADVENTURERS.NIMBLE.TEMP_HP", type: "value", path: "system.attributes.hp.temp"},
          {id: "armor", icon: "fa-solid fa-shield", label: "PGT.ADVENTURERS.NIMBLE.ARMOR", type: "value", path: "system.attributes.armor.value"},
          {id: "wounds", icon: "fa-solid fa-heart-crack", label: "PGT.ADVENTURERS.NIMBLE.WOUNDS", type: "current-max", pathCurrent: "system.attributes.wounds.value", pathMax: "system.attributes.wounds.max"},
          {id: "mana", icon: "fa-solid fa-sparkles", label: "PGT.ADVENTURERS.NIMBLE.MANA", type: "current-max", pathCurrent: "system.resources.mana.current", pathMax: "system.resources.mana.max"},
          {id: "speed", icon: "fa-solid fa-person-running", label: "PGT.ADVENTURERS.CORE.SPEED", type: "value", path: "system.attributes.movement.walk"},
          {id: "initiative", icon: "fa-solid fa-bolt", label: "PGT.INITIATIVE", type: "value", path: "system.attributes.initiative.mod"}
        ]
      },
      {
        id: "ability",
        icon: "fa-solid fa-dumbbell",
        label: "PGT.ADVENTURERS.TAB.ABILITY",
        direction: "row",
        fields: abilityFields
      },
      {
        id: "save",
        icon: "fa-solid fa-shield",
        label: "PGT.ADVENTURERS.TAB.SAVE",
        direction: "row",
        fields: saveFields
      },
      {
        id: "skills",
        icon: "fa-solid fa-pen-ruler",
        label: "PGT.ADVENTURERS.TAB.SKILL",
        direction: "column",
        fields: skillFields
      }
    ],
    initialTab: "core"
  };
}

function nameField() {
  return {
    id: "name",
    icon: "fa-solid fa-signature",
    label: "PGT.ADVENTURERS.CORE.NAME",
    type: "name-icon"
  };
}
