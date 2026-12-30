/// A physical pass keeps its identity across loans. Only the issuer can append activities.
module hsaas_pass::audit;

use sui::dynamic_field as df;
use sui::event;

const E_AUTH: u64 = 0;
const E_FORMAT: u64 = 1;
const E_DUPLICATE: u64 = 2;
const E_ORDER: u64 = 3;
const E_TRANSITION: u64 = 4;

public struct PassIndex has key {
    id: UID,
    publisher: address,
}

public struct PassToken has key {
    id: UID,
    index: ID,
    publisher: address,
    pass_key: vector<u8>,
    next_sequence: u64,
    state: u8,
}

public struct Activity has copy, drop, store {
    event_key: vector<u8>,
    kind: u8,
    occurred_ms: u64,
    origin: u8,
    commitment: vector<u8>,
    legacy_reference: vector<u8>,
}

public struct Recorded has copy, drop {
    token: ID,
    sequence: u64,
    kind: u8,
}

fun init(ctx: &mut TxContext) {
    transfer::share_object(PassIndex { id: object::new(ctx), publisher: ctx.sender() });
}

/// Create and register the first activity atomically. A retry resolves the existing index entry.
public fun create_pass(
    index: &mut PassIndex, pass_key: vector<u8>, event_key: vector<u8>, kind: u8,
    occurred_ms: u64, origin: u8, commitment: vector<u8>, legacy_reference: vector<u8>,
    ctx: &mut TxContext,
) {
    assert!(ctx.sender() == index.publisher, E_AUTH);
    assert!(pass_key.length() == 16 && kind == 0, E_FORMAT);
    assert!(!df::exists(&index.id, pass_key), E_DUPLICATE);
    let mut token = PassToken {
        id: object::new(ctx), index: object::id(index), publisher: index.publisher,
        pass_key, next_sequence: 0, state: 0,
    };
    df::add(&mut index.id, pass_key, object::id(&token));
    record(&mut token, 0, Activity { event_key, kind, occurred_ms, origin, commitment, legacy_reference });
    transfer::share_object(token);
}

/// Only this pass is mutable on subsequent writes. No operation can replace or remove an entry.
public fun append_activity(
    token: &mut PassToken, pass_key: vector<u8>, sequence: u64, event_key: vector<u8>, kind: u8,
    occurred_ms: u64, origin: u8, commitment: vector<u8>, legacy_reference: vector<u8>,
    ctx: &TxContext,
) {
    assert!(ctx.sender() == token.publisher && pass_key == token.pass_key, E_AUTH);
    assert!(kind != 0, E_FORMAT);
    record(token, sequence, Activity { event_key, kind, occurred_ms, origin, commitment, legacy_reference });
}

fun record(token: &mut PassToken, sequence: u64, activity: Activity) {
    assert!(activity.event_key.length() == 16 && activity.commitment.length() == 32, E_FORMAT);
    assert!(activity.origin <= 2 && (if (activity.origin == 1) {
        activity.legacy_reference.length() == 176
    } else { activity.legacy_reference.is_empty() }), E_FORMAT);
    assert!(sequence == token.next_sequence, E_ORDER);
    assert!(!df::exists(&token.id, activity.event_key), E_DUPLICATE);
    let kind = activity.kind;
    token.state = transition(token.state, kind);
    df::add(&mut token.id, activity.event_key, sequence);
    df::add(&mut token.id, sequence, activity);
    token.next_sequence = sequence + 1;
    event::emit(Recorded { token: object::id(token), sequence, kind });
}

/// States are available, issued, overdue, lost and disabled. Restricted activity leaves custody intact.
fun transition(state: u8, kind: u8): u8 {
    if (kind == 0 && state == 0) 0
    else if (kind == 1 && state == 0) 1
    else if (kind == 2 && (state == 1 || state == 2)) 0
    else if (kind == 3 && state == 1) 2
    else if (kind == 4 && state <= 2) 3
    else if (kind == 5 && state == 0) 4
    else if (kind == 6 && (state == 3 || state == 4)) 0
    else if (kind == 7 || (kind == 8 && state == 2)) state
    else abort E_TRANSITION
}
