import { readFileSync, writeFileSync } from 'fs';

const rules = `
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    function incoming() { return request.resource.data; }
    function existing() { return resource.data; }
    function isSignedIn() { return request.auth != null; }
    function isValidId(id) { return id is string && id.size() > 0 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\\\-]+$'); }

    // Helpers for Room
    function isPlayerInRoom(roomId) {
      return exists(/databases/$(database)/documents/rooms/$(roomId)/players/$(request.auth.uid));
    }

    function isValidRoomCreate(data) {
      return data.keys().hasAll(['hostId', 'gameState', 'maxPlayers', 'createdAt', 'calledNumbers']) &&
             data.keys().size() == 5 &&
             data.hostId == request.auth.uid &&
             data.gameState == 'setup' &&
             data.maxPlayers is number && data.maxPlayers >= 2 && data.maxPlayers <= 6 &&
             data.createdAt == request.time &&
             data.calledNumbers is list && data.calledNumbers.size() == 0;
    }

    function checkRoomUpdate(data, oldData) {
      return (
        // Action: Start game (Host only)
        (
          oldData.hostId == request.auth.uid &&
          oldData.gameState == 'setup' &&
          data.gameState == 'playing' &&
          data.startTime == request.time &&
          incoming().diff(existing()).affectedKeys().hasOnly(['gameState', 'startTime'])
        ) ||
        // Action: Call Number (Host only, playing phase)
        (
          oldData.hostId == request.auth.uid &&
          oldData.gameState == 'playing' &&
          data.calledNumbers is list &&
          data.calledNumbers.size() <= 99 &&
          data.lastCalledTime == request.time &&
          incoming().diff(existing()).affectedKeys().hasOnly(['calledNumbers', 'lastCalledTime'])
        ) ||
        // Action: Trigger Final Phase (Any player, playing phase)
        (
          oldData.gameState == 'playing' &&
          data.gameState == 'final' &&
          incoming().diff(existing()).affectedKeys().hasOnly(['gameState'])
        ) ||
        // Action: Claim Win (Any player, final phase)
        (
          oldData.gameState == 'final' &&
          data.gameState == 'finished' &&
          data.winnerId == request.auth.uid &&
          incoming().diff(existing()).affectedKeys().hasOnly(['gameState', 'winnerId'])
        )
      );
    }

    match /rooms/{roomId} {
      allow get: if isSignedIn() && isValidId(roomId);
      allow list: if isSignedIn(); // We could restrict this based on where clauses if needed, but safe to list standard public rooms

      allow create: if isSignedIn() && isValidId(roomId) && isValidRoomCreate(incoming());
      
      allow update: if isSignedIn() && isValidId(roomId) &&
                    (existing().hostId == request.auth.uid || isPlayerInRoom(roomId)) &&
                    checkRoomUpdate(incoming(), existing());
      
      allow delete: if false; // do not allow delete for now

      match /players/{playerId} {
        allow read: if isSignedIn();

        allow create: if isSignedIn() &&
                      isValidId(playerId) &&
                      playerId == request.auth.uid &&
                      incoming().keys().hasAll(['userId', 'name', 'ready', 'board', 'bangCount', 'joinedAt']) &&
                      incoming().keys().size() == 6 &&
                      incoming().userId == request.auth.uid &&
                      incoming().name is string && incoming().name.size() > 0 && incoming().name.size() <= 64 &&
                      incoming().ready == false &&
                      incoming().board is list && incoming().board.size() == 25 &&
                      incoming().bangCount == 0 &&
                      incoming().joinedAt == request.time &&
                      get(/databases/$(database)/documents/rooms/$(roomId)).data.gameState == 'setup';

        allow update: if isSignedIn() &&
                      isValidId(playerId) &&
                      playerId == request.auth.uid &&
                      (
                        // Action: Update setup
                        (
                          get(/databases/$(database)/documents/rooms/$(roomId)).data.gameState == 'setup' &&
                          incoming().board is list && incoming().board.size() == 25 &&
                          incoming().ready is bool &&
                          incoming().diff(existing()).affectedKeys().hasOnly(['ready', 'board'])
                        ) ||
                        // Action: Update Bangs
                        (
                          get(/databases/$(database)/documents/rooms/$(roomId)).data.gameState == 'playing' &&
                          incoming().bangCount is number && incoming().bangCount >= 0 && incoming().bangCount <= 5 &&
                          incoming().diff(existing()).affectedKeys().hasOnly(['bangCount'])
                        ) ||
                        // Action: Final Bang Time
                        (
                          get(/databases/$(database)/documents/rooms/$(roomId)).data.gameState == 'final' &&
                          incoming().finalBangTime == request.time &&
                          incoming().diff(existing()).affectedKeys().hasOnly(['finalBangTime'])
                        )
                      );
                      
        allow delete: if isSignedIn() && playerId == request.auth.uid; // allows leaving
      }
    }
  }
}
`;

writeFileSync('DRAFT_firestore.rules', rules.trim());
console.log("Draft rules created.");
