<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Message;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class MessageController extends Controller
{
	public function conversations(Request $request)
	{
		$user = $request->user();

		$messages = Message::with([
				'sender:id,name,email,profile_photo_path,program,college,batch_year',
				'recipient:id,name,email,profile_photo_path,program,college,batch_year',
			])
			->where(function ($query) use ($user) {
				$query->where('sender_id', $user->id)
					->orWhere('recipient_id', $user->id);
			})
			->orderByDesc('created_at')
			->get();

		$conversations = [];

		foreach ($messages as $message) {
			$partner = $message->sender_id === $user->id ? $message->recipient : $message->sender;
			if (!$partner) {
				continue;
			}

			$key = $partner->id;

			if (!isset($conversations[$key])) {
				$conversations[$key] = [
					'id' => $this->conversationKey($user->id, $partner->id),
					'partner_id' => $partner->id,
					'partner' => [
						'id' => $partner->id,
						'name' => $partner->name,
						'email' => $partner->email,
						'program' => $partner->program,
						'college' => $partner->college,
						'batch_year' => $partner->batch_year,
						'profile_photo_path' => $partner->profile_photo_path,
					],
					'last_message' => $message->body,
					'last_message_at' => $message->created_at,
					'last_message_sender_id' => $message->sender_id,
					'unread_count' => 0,
				];
			}

			if ($message->recipient_id === $user->id && is_null($message->read_at)) {
				$conversations[$key]['unread_count']++;
			}
		}

		return response()->json([
			'data' => array_values($conversations),
		]);
	}

	public function thread(Request $request, User $user)
	{
		$authUser = $request->user();

		if ($authUser->id === $user->id) {
			throw ValidationException::withMessages([
				'user' => 'You cannot open a conversation with yourself.',
			]);
		}

		$messages = Message::with([
				'sender:id,name,profile_photo_path',
				'recipient:id,name,profile_photo_path',
			])
			->where(function ($query) use ($authUser, $user) {
				$query->where('sender_id', $authUser->id)
					->where('recipient_id', $user->id);
			})
			->orWhere(function ($query) use ($authUser, $user) {
				$query->where('sender_id', $user->id)
					->where('recipient_id', $authUser->id);
			})
			->orderBy('created_at')
			->get();

		Message::where('sender_id', $user->id)
			->where('recipient_id', $authUser->id)
			->whereNull('read_at')
			->update(['read_at' => now()]);

		return response()->json([
			'data' => $messages,
		]);
	}

	public function store(Request $request)
	{
		$authUser = $request->user();

		$data = $request->validate([
			'recipient_id' => ['required', 'exists:users,id'],
			'message' => ['required', 'string', 'max:5000'],
		]);

		if ((int) $data['recipient_id'] === $authUser->id) {
			throw ValidationException::withMessages([
				'recipient_id' => 'You cannot send a message to yourself.',
			]);
		}

		$message = Message::create([
			'sender_id' => $authUser->id,
			'recipient_id' => $data['recipient_id'],
			'body' => trim($data['message']),
		]);

		$message->load(['sender:id,name,profile_photo_path', 'recipient:id,name,profile_photo_path']);

		return response()->json([
			'data' => $message,
			'message' => 'Message sent successfully.',
		], 201);
	}

	protected function conversationKey(int $first, int $second): string
	{
		$pair = [$first, $second];
		sort($pair);

		return implode('-', $pair);
	}
}
