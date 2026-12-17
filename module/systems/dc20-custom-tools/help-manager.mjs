import { BaseDialog } from "/modules/pazindor-dev-essentials/module/dialog/base-dialog.mjs";

class HelpManager extends BaseDialog {

  constructor(options={}) {
    super(options);
    canvas.tokens.activate();
    this.dice = "";
    this.duration = "";
    this.selected = "";
  }

  /** @override */
  static PARTS = {
    root: {
      template: "modules/pazindor-gm-tools/templates/dc20-custom-tools/help-manager.hbs",
    }
  };

  _initializeApplicationOptions(options) {
    const initialized = super._initializeApplicationOptions(options);
    initialized.window.title = "dc20rpg.dialog.help.title";
    initialized.window.icon = "fa-solid fa-dice-d8";
    initialized.position.width = 500;
    initialized.actions.apply = this._onApply;
    return initialized;
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    context.dices = {
      8: "d8", 6: "d6", 4: "d4", 10: "d10", 12: "d12",
    }
    context.durations = CONFIG.DC20RPG.DROPDOWN_DATA.helpDiceDuration;
    context.dice = this.dice;
    context.duration = this.duration;
    context.selected = this.selected;
    context.helpChecks = this.#addSaves({...CONFIG.DC20RPG.ROLL_KEYS.allChecks});
    return context;
  }

  #addSaves(options) {
    for (const [key, label] of Object.entries(CONFIG.DC20RPG.ROLL_KEYS.saveTypes)) {
      options[`${key}#save`] = label;
    }
    return options;
  }

  async _onApply(event, target) {
    event.preventDefault();

    const tokens = PDE.utils.getSelectedTokens();
    for (const token of tokens) {
      const actor = token.actor;
      if (!actor) continue;
      const [check, save] = this.selected.split("#");
      const value = parseInt(this.dice);
      const duration = this.duration;

      const helpData = {
        dice: Math.abs(value), 
        duration: duration,
        check: check,
        save: !!save,
        helper: {
          name: game.i18n.localize("dc20rpg.dialog.help.title"),
          uuid: "roll-manager",
        },
        ignoreDiceLimit: true,
        ignoreOnePerSourceLimit: true
      }
      actor.help.prepare(helpData);
    }
  }
}

let helpManagerWindow;
export function openHelpManager() {
  if (!helpManagerWindow) {
    helpManagerWindow = new HelpManager();
  }
  if (helpManagerWindow.rendered) helpManagerWindow.close();
  else helpManagerWindow.render(true);
}