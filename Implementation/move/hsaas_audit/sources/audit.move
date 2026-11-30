/// A deployment-scoped append-only commitment registry. No personal values enter Move arguments.
module hsaas_audit::audit;

use sui::dynamic_field as df;
use sui::event;

const E_UNAUTHORIZED: u64 = 0;
const E_LENGTH: u64 = 1;
const E_MISMATCH: u64 = 2;

public struct Registry has key {
    id: UID,
    publisher: address,
    schema: u64,
}

public struct Receipt has copy, drop, store {
    event_id: vector<u8>,
    commitment: vector<u8>,
    actor: vector<u8>,
    schema: u64,
}

public struct Committed has copy, drop {
    registry: ID,
    event_id: vector<u8>,
    commitment: vector<u8>,
    actor: vector<u8>,
    schema: u64,
}

/// Publishing creates one registry permanently restricted to the publishing project wallet.
fun init(ctx: &mut TxContext) {
    transfer::share_object(Registry {id: object::new(ctx), publisher: ctx.sender(), schema: 1});
}

/// Repeating an identical event is a no-op; conflicting payloads abort and cannot replace evidence.
public fun commit(registry: &mut Registry, event_id: vector<u8>, commitment: vector<u8>, actor: vector<u8>, ctx: &TxContext) {
    assert!(ctx.sender() == registry.publisher, E_UNAUTHORIZED);
    assert!(event_id.length() == 16 && commitment.length() == 32 && actor.length() == 16, E_LENGTH);
    if (df::exists(&registry.id, event_id)) {
        let old: &Receipt = df::borrow(&registry.id, event_id);
        assert!(old.commitment == commitment && old.actor == actor && old.schema == 1, E_MISMATCH);
        return
    };
    df::add(&mut registry.id, event_id, Receipt {event_id, commitment, actor, schema: 1});
    event::emit(Committed {registry: registry.id.to_inner(), event_id, commitment, actor, schema: 1});
}
