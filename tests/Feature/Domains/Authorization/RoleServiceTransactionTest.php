<?php

use App\Domains\Authorization\Models\AccessRule;
use App\Domains\Authorization\Models\Permission;
use App\Domains\Authorization\Models\PermissionGroup;
use App\Domains\Authorization\Models\Role;
use App\Domains\Authorization\Services\RoleService;
use App\Models\User;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Role persistence is multi-write (role row + access rules + caches + audit
 * events), so the writes share one transaction and everything that must not
 * be observed half-done — the version bump, the events, the per-user cache
 * refresh — happens only after the transaction is durable.
 */
describe('role service transactions', function () {
    it('rolls the role back when permission syncing fails during update', function () {
        $role = Role::create([
            'name' => 'transient-role',
            'display_name' => 'نام اصلی',
            'is_active' => true,
        ]);

        $request = Request::create('/', 'POST', [
            'access_rules' => [
                ['permission_id' => 1, 'effect' => 'not-a-real-effect'],
            ],
        ]);

        try {
            app(RoleService::class)->update($role, ['display_name' => 'نام تغییرکرده'], $request);
            $this->fail('The invalid rule effect should have aborted the update.');
        } catch (\ValueError) {
            // AccessRuleEffect::from() refuses the unknown effect inside the
            // transaction — the expected failure path.
        }

        expect($role->fresh()->display_name)->toBe('نام اصلی')
            ->and($role->fresh()->accessRules()->count())->toBe(0);
    });

    it('keeps batch permission assignment atomic', function () {
        $group = PermissionGroup::firstOrCreate(
            ['slug' => 'test'],
            ['name' => 'Test Group', 'sort_order' => 999],
        );
        $permissionA = Permission::firstOrCreate(
            ['name' => 'batch-perm-a'],
            ['display_name' => 'Batch A', 'group_id' => $group->id],
        );
        $permissionB = Permission::firstOrCreate(
            ['name' => 'batch-perm-b'],
            ['display_name' => 'Batch B', 'group_id' => $group->id],
        );

        $roleA = Role::create(['name' => 'batch-a', 'display_name' => 'A', 'is_active' => true]);
        $roleB = Role::create(['name' => 'batch-b', 'display_name' => 'B', 'is_active' => true]);

        try {
            app(RoleService::class)->batchAssign(
                [$roleA->id, $roleB->id, 999999],
                [$permissionA->id, $permissionB->id],
            );
            $this->fail('The missing role id should have aborted the batch.');
        } catch (ModelNotFoundException) {
            // The third id does not exist — the expected failure path.
        }

        expect(AccessRule::query()->whereIn('role_id', [$roleA->id, $roleB->id])->count())->toBe(0);
    });

    it('joins assignRole writes with a surrounding transaction', function () {
        $user = User::factory()->create();
        $role = Role::create(['name' => 'outer-tx-role', 'display_name' => 'R', 'is_active' => true]);

        try {
            DB::transaction(function () use ($user, $role): void {
                $user->assignRole($role->id, true);

                throw new RuntimeException('force rollback');
            });
        } catch (RuntimeException) {
            // The surrounding transaction is rolled back on purpose.
        }

        expect(DB::table('role_user')->where('user_id', $user->id)->count())->toBe(0)
            ->and($user->fresh()->active_role_id)->toBeNull();
    });

    it('clears the active role together with the pivot on removeRole', function () {
        $user = User::factory()->create();
        $role = Role::create(['name' => 'removable-role', 'display_name' => 'R', 'is_active' => true]);

        $user->assignRole($role->id, true);
        $user->removeRole($role->id);

        expect(DB::table('role_user')->where('user_id', $user->id)->count())->toBe(0)
            ->and($user->fresh()->active_role_id)->toBeNull();
    });
});
