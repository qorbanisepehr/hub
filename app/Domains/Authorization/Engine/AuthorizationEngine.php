<?php

namespace App\Domains\Authorization\Engine;

use App\Domains\Authorization\Enums\AccessRuleEffect;
use App\Domains\Authorization\Models\AccessRule;
use App\Domains\Authorization\Models\Permission;
use App\Domains\Authorization\Models\Role;
use App\Domains\Authorization\Policies\ConditionEvaluator;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Pure rule evaluation. Given an actor, a permission, and the access rules of
 * the actor's active role (plus its inheritance chain), produces an
 * AuthorizationDecision.
 *
 * Rules:
 * - Default deny: no matching rule means denied.
 * - Deny precedence: any matched deny rule blocks access regardless of allows.
 * - A rule without a policy is unconditional; a rule with a policy matches only
 *   when the condition tree evaluates to true against actor/resource/context.
 */
final class AuthorizationEngine
{
    public function __construct(
        private readonly ConditionEvaluator $evaluator,
    ) {}

    /**
     * Request-scoped lookups so that per-row capability evaluation (e.g. a
     * 50-row employee page calling the same permission set on every row) hits
     * the database once per unique permission/role instead of once per row.
     * The engine is resolved as a singleton, so these live for the request and
     * are discarded when it ends (a fresh instance per request in tests).
     *
     * @var array<string, Permission|null>
     */
    private array $permissionCache = [];

    /** @var array<string, Collection<int, AccessRule>> */
    private array $rulesCache = [];

    /**
     * Request-scoped memoization of row-independent decisions. A rule set
     * without policies cannot depend on the resource, and a null resource
     * makes policy rules match unconditionally — in both cases one answer
     * serves every row of a list (a 50-row employee page asks the same seven
     * questions per row; here they are answered once). Detail (explain)
     * evaluations are never memoized, so the explain surface always shows
     * the full per-rule breakdown.
     *
     * @var array<string, AuthorizationDecision>
     */
    private array $decisionCache = [];

    public function evaluate(
        User $actor,
        string $permission,
        mixed $resource = null,
        ?AuthorizationContext $context = null,
        bool $withPolicyDetail = false,
    ): AuthorizationDecision {
        $permissionModel = $this->findPermission($permission);
        $role = $permissionModel !== null ? $this->resolveActiveRole($actor) : null;

        if ($permissionModel === null || $role === null) {
            return $this->noRulesDecision($permissionModel, $role);
        }

        $rules = $this->rulesFor($role, $permissionModel->id);

        if ($rules->isEmpty()) {
            return $this->noRulesDecision($permissionModel, $role);
        }

        $memoKey = null;

        if ($rules->every(fn (AccessRule $rule) => $rule->policy === null)) {
            $memoKey = $role->id.':'.$permission;
        } elseif ($resource === null) {
            $memoKey = $role->id.':'.$permission.':null-resource';
        }

        if ($memoKey !== null && ! $withPolicyDetail && ($this->decisionCache[$memoKey] ?? null) !== null) {
            return $this->decisionCache[$memoKey];
        }

        $matchedDeny = [];
        $matchedAllow = [];
        $policyResults = [];

        foreach ($rules as $rule) {
            $matches = $this->matches($rule, $actor, $resource, $context);

            if ($withPolicyDetail && $rule->policy !== null) {
                $policyResults[] = [
                    'role_id' => $rule->role_id,
                    'role_name' => $rule->role?->name,
                    'effect' => $rule->effect->value,
                    'priority' => $rule->priority,
                    'policy' => $rule->policy,
                    'result' => $matches,
                ];
            }

            if ($rule->effect === AccessRuleEffect::Deny) {
                if ($matches) {
                    $matchedDeny[] = $rule;
                }
            } elseif ($matches) {
                $matchedAllow[] = $rule;
            }
        }

        if ($matchedDeny !== []) {
            $decision = AuthorizationDecision::deny(
                reason: 'explicit_deny',
                deniedRules: $this->describe($matchedDeny),
                policyResults: $policyResults,
            );
        } elseif ($matchedAllow !== []) {
            $decision = AuthorizationDecision::allow(
                reason: 'allow',
                matchedRules: $this->describe($matchedAllow),
                policyResults: $policyResults,
            );
        } else {
            $decision = AuthorizationDecision::deny(
                reason: 'no_matching_rule',
                policyResults: $policyResults,
            );
        }

        if ($memoKey !== null && ! $withPolicyDetail) {
            $this->decisionCache[$memoKey] = $decision;
        }

        return $decision;
    }

    /**
     * Every active access rule that applies to the given permission on the
     * actor's active role chain. Used by can() evaluation and by scope(), which
     * needs the raw policies to build query constraints.
     *
     * @return Collection<int, AccessRule>
     */
    public function rulesForPermission(User $actor, string $permission): Collection
    {
        $permissionModel = $this->findPermission($permission);

        if (! $permissionModel) {
            return collect();
        }

        $role = $this->resolveActiveRole($actor);

        if (! $role) {
            return collect();
        }

        return $this->rulesFor($role, $permissionModel->id);
    }

    private function findPermission(string $permission): ?Permission
    {
        if (array_key_exists($permission, $this->permissionCache)) {
            return $this->permissionCache[$permission];
        }

        $model = Permission::query()
            ->where('name', $permission)
            ->where('is_active', true)
            ->first();

        // Cache only hits. A miss is not memoized so a permission created later
        // in the same request/application lifetime is still discovered.
        if ($model !== null) {
            $this->permissionCache[$permission] = $model;
        }

        return $model;
    }

    private function noRulesDecision(
        ?Permission $permissionModel,
        ?Role $role,
    ): AuthorizationDecision {
        if ($permissionModel === null) {
            return AuthorizationDecision::deny('permission_not_found');
        }

        if ($role === null) {
            return AuthorizationDecision::deny('no_active_role');
        }

        return AuthorizationDecision::deny('no_matching_rule');
    }

    private function matches(
        AccessRule $rule,
        User $actor,
        mixed $resource,
        ?AuthorizationContext $context,
    ): bool {
        if ($rule->policy === null) {
            return true;
        }

        if ($resource === null) {
            // No concrete resource (e.g. viewAny/list capability check): the
            // rule grants the capability and row-level visibility is enforced
            // by scope(). Evaluating a resource-relative condition here would
            // wrongly deny list access.
            return true;
        }

        return $this->evaluator->evaluates($rule->policy, $actor, $resource, $context);
    }

    /**
     * The role the actor currently acts under: the active role when set,
     * otherwise the first active assigned role.
     */
    public function resolveActiveRole(User $actor): ?Role
    {
        $activeRole = $actor->activeRole;

        if ($activeRole && $activeRole->is_active) {
            return $activeRole;
        }

        return $actor->roles()->where('is_active', true)->first();
    }

    /**
     * Active access rules for the given permission across the role inheritance chain.
     *
     * @return Collection<int, AccessRule>
     */
    private function rulesFor(Role $role, int $permissionId): Collection
    {
        $key = $role->id.':'.$permissionId;

        if (array_key_exists($key, $this->rulesCache)) {
            return $this->rulesCache[$key];
        }

        $rules = AccessRule::query()
            ->whereIn('role_id', $role->getInheritedRoleIds())
            ->where('permission_id', $permissionId)
            ->where('is_active', true)
            ->with('role:id,name')
            ->get();

        // Cache only a non-empty result; an empty rule set is not memoized so
        // rules granted later in the same request are still observed.
        if ($rules->isNotEmpty()) {
            $this->rulesCache[$key] = $rules;
        }

        return $rules;
    }

    /**
     * @param  Collection<int, AccessRule>|array<int, AccessRule>  $rules
     * @return array<int, array<string, mixed>>
     */
    private function describe(Collection|array $rules): array
    {
        $rules = $rules instanceof Collection ? $rules->all() : $rules;

        return array_map(fn (AccessRule $rule) => [
            'role_id' => $rule->role_id,
            'role_name' => $rule->role?->name,
            'effect' => $rule->effect->value,
            'priority' => $rule->priority,
            'has_policy' => $rule->policy !== null,
        ], $rules);
    }
}
