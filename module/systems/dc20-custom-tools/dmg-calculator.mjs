import { BaseDialog } from "/modules/pazindor-dev-essentials/module/dialog/base-dialog.mjs";

export class DamageCalculator extends BaseDialog {

  constructor(options={}) {
    super(options);
    canvas.tokens.activate();
    this.calculationType = "";
    this.distance = 0;
    this._prepareTokens();
  }

  _prepareTokens() {
    const tokens = {} 
    PDE.utils.getSelectedTokens()
      .filter(token => token.actor)
      .forEach(token => {
        tokens[token.id] = {
          token: token,
          shareDamage: false,
          uncontrolled: false,
          damage: null,
          damageTitle: null,
        }
      });
    this.tokens = tokens;
  }

  /** @override */
  static PARTS = {
    root: {
      template: "modules/pazindor-gm-tools/templates/dc20-custom-tools/dmg-calculator.hbs",
    }
  };

  _initializeApplicationOptions(options) {
    const initialized = super._initializeApplicationOptions(options);
    initialized.window.title = "dc20rpg.dialog.dmgCalculator.title";
    initialized.window.icon = "fa-solid fa-calculator";
    initialized.position.width = 500;

    initialized.actions.apply = this._onApply;
    initialized.actions.refresh = this._onRefresh;
    return initialized;
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    await this._calculate(this.calculationType === "fall");
    context.tokens = this.tokens;
    
    context.calculationType = this.calculationType;
    context.calculationTypes = {
      fall: "Falling Damage",
      collision: "Collision Damage"
    }
    if (this.calculationType) context.showConfig = true;

    context.distance = this.distance;
    context.dmgType = "bludgeoning";
    context.hasTokens = Object.keys(this.tokens).length > 0;
    
    return context;
  }

  async _calculate(fall) {
    for (const wrapper of Object.values(this.tokens)) {
      const system = wrapper.token.actor.system;
      let damageValue = this.distance;

       // The creature can reduce this damage by its Agility
      if (fall) {
        let fallReductionKey = "agi";
        const reduction = Math.max(system.attributes[fallReductionKey].value, 0);
        if (!wrapper.uncontrolled) damageValue -= reduction;
      }

      if (wrapper.shareDamage) {
        damageValue = Math.ceil(damageValue/2);
      }

      const source = fall ? "Falling Damage" : "Collision Damage";
      const dmgWrapper = { value: damageValue, source: source, type: "bludgeoning" };
      const target = DC20.DC20Target.fromToken(wrapper.token);
      target.addDamageRoll(dmgWrapper);
      await target.calculateDamage({});
      wrapper.damage = target.calculated.damage[0]?.clear?.value;
      wrapper.damageTitle = `Apply ${wrapper.damage} Bludgeoning Damage`;
    }
  }

  async _onApply(event, target) {
    event.preventDefault();
    const dataset = target.dataset;
    const tokenId = dataset.tokenId;
    
    const source = this.calculationType === "fall" ? "Falling Damage" : "Collision Damage";
    const wrapper = this.tokens[tokenId];
    const damage = {
      value: wrapper.damage,
      source: source
    };
    const actor = wrapper.token.actor;
    DC20.DC20Target.quickApplyDamageFor(actor, damage);
  }

  _onRefresh() {
    event.preventDefault();
    this._prepareTokens();
    this.render();
  }
}

let dmgCalculatorWindow;
export function openDamageCalculator() {
  if (!dmgCalculatorWindow) {
    dmgCalculatorWindow = new DamageCalculator();
  }
  if (dmgCalculatorWindow.rendered) dmgCalculatorWindow.close();
  else dmgCalculatorWindow.render(true);
}