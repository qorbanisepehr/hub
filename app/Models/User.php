<?php

namespace App\Models;

use App\Contracts\OtpVerifiable;
use App\Domains\Employee\Models\Employee;
use App\Models\Traits\HasRoles;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'avatar_url', 'email', 'phone', 'username', 'is_active', 'password', 'active_role_id'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements OtpVerifiable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasRoles, Notifiable;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function getOtpIdentifier(): string
    {
        return "user:{$this->id}";
    }

    /**
     * Login OTP is one-shot; the issued session/token is the verified state,
     * so there is no persistent flag to set.
     */
    public function markOtpVerified(string $channel): void
    {
        // no-op for the login flow.
    }

    public function isOtpVerified(string $channel): bool
    {
        return false;
    }

    /** @return HasOne<Employee, $this> */
    public function employee(): HasOne
    {
        return $this->hasOne(Employee::class);
    }

    /**
     * Per-recipient private broadcast channel (architecture §31). Resolved by
     * the framework when a notification's `broadcastOn()` is empty, so one
     * shared notification instance stays isolated per user.
     */
    public function receivesBroadcastNotificationsOn(Notification $notification): string
    {
        return 'users.'.$this->getKey().'.notifications';
    }

    public function getAvatarDisk(): string
    {
        return 'avatars';
    }

    public function getAvatarStoragePath(): string
    {
        $employee = $this->employee;

        if ($employee?->personnel_code) {
            return $employee->personnel_code.'/avatar';
        }

        return 'avatars/'.$this->id;
    }

    public function getAvatarFullPath(): ?string
    {
        if (! $this->avatar_url || str_starts_with($this->avatar_url, 'http')) {
            return null;
        }

        return $this->getAvatarStoragePath().'/'.$this->avatar_url;
    }

    /**
     * Public, immutable, versioned URL of the avatar. The route is public
     * (avatars are org-facing profile data, not private content) and the
     * version query param carries the file mtime, so a re-upload produces a
     * fresh URL and browsers never serve a stale file. The random filename
     * already changes per upload; the mtime additionally busts the cache for
     * users without an avatar_url rewrite.
     */
    public function getServeAvatarUrl(): ?string
    {
        if (! $this->avatar_url) {
            return null;
        }

        $path = $this->getAvatarFullPath();
        $disk = Storage::disk($this->getAvatarDisk());

        // Missing file (avatar_url left over from a lost disk): keep the URL
        // shape with a zero version instead of failing the whole response.
        $version = ($path && $disk->exists($path)) ? (int) $disk->lastModified($path) : 0;

        return route('auth.avatar.serve', ['user' => $this->id, 'v' => $version], absolute: false);
    }

    public function storeAvatar(string $contents, string $extension): string
    {
        $filename = bin2hex(random_bytes(16)).'.'.$extension;
        $path = $this->getAvatarStoragePath().'/'.$filename;

        Storage::disk($this->getAvatarDisk())->put($path, $contents);

        if ($this->avatar_url) {
            $this->deleteAvatarFromDisk();
        }

        $this->update(['avatar_url' => $filename]);

        return $path;
    }

    public function deleteAvatarFromDisk(): void
    {
        $fullPath = $this->getAvatarFullPath();

        if ($fullPath && Storage::disk($this->getAvatarDisk())->exists($fullPath)) {
            Storage::disk($this->getAvatarDisk())->delete($fullPath);
        }

        $this->update(['avatar_url' => null]);
    }
}
