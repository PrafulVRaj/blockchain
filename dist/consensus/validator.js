export var ValidatorStatus;
(function (ValidatorStatus) {
    ValidatorStatus["ACTIVE"] = "active";
    ValidatorStatus["JAILED"] = "jailed";
    ValidatorStatus["EXITED"] = "exited";
    ValidatorStatus["PENDING"] = "pending";
})(ValidatorStatus || (ValidatorStatus = {}));
/**
 * Represents a validator in the PoS consensus.
 */
export class Validator {
    address;
    publicKey;
    stake;
    status;
    joinedEpoch;
    lastProposedSlot;
    totalProposed;
    totalMissed;
    slashCount;
    reward;
    constructor(address, publicKey, stake, status = ValidatorStatus.PENDING, joinedEpoch = 0) {
        this.address = address.toLowerCase();
        this.publicKey = publicKey;
        this.stake = stake;
        this.status = status;
        this.joinedEpoch = joinedEpoch;
        this.lastProposedSlot = -1;
        this.totalProposed = 0;
        this.totalMissed = 0;
        this.slashCount = 0;
        this.reward = 0n;
    }
    /**
     * Jail the validator (for misbehavior or missed blocks).
     */
    jail() {
        this.status = ValidatorStatus.JAILED;
    }
    /**
     * Slash the validator: forfeit a percentage of stake.
     */
    slash(percentage = 5) {
        const penalty = (this.stake * BigInt(percentage)) / 100n;
        this.stake -= penalty;
        this.slashCount++;
        if (this.slashCount >= 3) {
            this.status = ValidatorStatus.EXITED;
        }
        else {
            this.status = ValidatorStatus.JAILED;
        }
        return penalty;
    }
    /**
     * Exit the validator set voluntarily.
     */
    exit() {
        this.status = ValidatorStatus.EXITED;
    }
    /**
     * Activate the validator.
     */
    activate() {
        if (this.status !== ValidatorStatus.EXITED) {
            this.status = ValidatorStatus.ACTIVE;
        }
    }
    /**
     * Add rewards to the validator.
     */
    addReward(amount) {
        this.reward += amount;
    }
    toJSON() {
        return {
            address: this.address,
            publicKey: this.publicKey,
            stake: this.stake.toString(),
            status: this.status,
            joinedEpoch: this.joinedEpoch,
            lastProposedSlot: this.lastProposedSlot,
            totalProposed: this.totalProposed,
            totalMissed: this.totalMissed,
            slashCount: this.slashCount,
            reward: this.reward.toString(),
        };
    }
    static fromJSON(json) {
        const v = new Validator(json.address, json.publicKey, BigInt(json.stake), json.status, json.joinedEpoch);
        v.lastProposedSlot = json.lastProposedSlot;
        v.totalProposed = json.totalProposed;
        v.totalMissed = json.totalMissed;
        v.slashCount = json.slashCount;
        v.reward = BigInt(json.reward);
        return v;
    }
}
//# sourceMappingURL=validator.js.map