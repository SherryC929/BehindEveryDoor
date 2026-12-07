# Interaction data (Phase 5A)

The only persisted source of interaction data is `interactions` in
`src/services/interaction-service.js`. UI and Three.js objects are runtime views.
No images, URLs, meshes, textures, animation state or HTML are serialized.

## Schema v1

```js
{
  schemaVersion: 1,
  visitorId: 'local UUID, not an authenticated identity',
  createdAt: 'ISO timestamp', updatedAt: 'ISO timestamp',
  migrations: { favoritesV1: true },
  occupations: {
    lamplighter: {
      occupationId: 'lamplighter',
      firstVisitedAt: null, lastVisitedAt: null,
      isFavorite: false, favoritedAt: null,
      conversations: [{
        id: 'UUID', occupationId: 'lamplighter', questionId: 'stable question ID',
        question: 'original question', answer: 'original answer',
        firstAskedAt: 'ISO timestamp', lastAskedAt: 'ISO timestamp', timesAsked: 1
      }],
      stickers: [{
        id: 'UUID', occupationId: 'lamplighter', type: 'sticker',
        assetId: 'sticker-03', position: [0.7, 2, -0.066],
        rotation: [0, Math.PI, 0], width: 0.4032, height: 0.4032,
        order: 1, createdAt: 'ISO timestamp'
      }],
      notes: [{
        id: 'UUID', occupationId: 'lamplighter', type: 'note',
        text: 'Full text\nincluding line breaks', color: '#f2e9c9',
        position: [0.7, 2, -0.066], rotation: [0, Math.PI, 0],
        width: 0.4752, height: 0.4752, order: 2, createdAt: 'ISO timestamp'
      }],
      noteDraft: { text: 'Unplaced draft', color: '#f2e9c9', updatedAt: 'ISO timestamp' }
    }
  }
}
```

Empty collections are `[]`; an absent draft is `null`. Positions and rotations
are in the rotating door leaf's local space. Geometry width/height carry physical
size; scale is always 1 and is not stored. `order` is shared by notes and stickers.

## API

Await `init()` once before UI setup. Mutation methods update session memory and
queue asynchronous adapter writes: `visit`, `setFavorite`, `ask`, `savePlacement`,
`saveDraft`. Their promises report persistence success. `removeInteraction`
waits for durable deletion before removing data and the scene object; failure
keeps both and permits retry. `subscribe(listener)` returns an unsubscribe
function. `flush()` awaits queued writes. `exportData()` returns a detached JSON
snapshot. Getter results are also detached.

Scrapbook should use `getVisitedOccupations()`, `getFavoriteOccupations()`,
`getOccupationInteractions(id)`, `getConversationHistory(id)`,
`getPlacedStickers(id)`, `getPlacedNotes(id)` and subscribe to changes. Join
occupation IDs with `src/data/occupations.js` for title/profile assets, and sticker
asset IDs with `src/data/sticker-assets.js` for Vite-resolved PNG URLs. Do not
include noteDraft as a formal note. Do not create a second Scrapbook store.

## Storage and recovery

Key: `behindEveryDoor:interactionData:v1`.
Legacy `behindEveryDoor:savedOccupations:v1` is imported once; the migration marker
is written atomically with the new data. The legacy key is retained as backup.
An unparseable JSON value or unsupported version remains untouched and prevents
new writes to that key. The scene runs in memory and shows a saving warning.
Invalid individual records are skipped; valid sibling records are restored.
Storage denial/quota errors also show the warning. Later writes retry; pending
session state is saved when storage becomes available. Failed Undo retains the
object, rather than reporting a deletion which would reappear on refresh.

Draft input is debounced by 250 ms, with pagehide/visibility flush and immediate
save when finishing or choosing a paper color. An abrupt browser/process crash
can lose the latest debounce interval. Normal reload restores draft text/color
in Editing state. Ready/drag/reader/camera state is intentionally not persisted.

Missing sticker assets are skipped in the scene with a console warning but kept
in data. Restoring uses the existing mesh factory and freshly generated note
CanvasTextures. Restoration is idempotent by ID and never commits new history.

In the development browser console:

```js
behindEveryDoorData.export()
behindEveryDoorData.service.getOccupationInteractions('lamplighter')
```

Or inspect the key in DevTools → Application → Local Storage. This is scoped to
the browser origin; localhost ports/domains and deployment origins do not share
storage. Concurrent editing in multiple tabs is not merged in this phase.

## Extension points

Add occupation metadata under a new stable ID and pass that ID through the scene's
service calls. Add its page/question data using the existing modules. The service
is already occupation-independent; no second store is needed.

For future Supabase integration implement asynchronous `load()` / `save(data)`
behind `StorageAdapter`, inject it into `createInteractionService`, and add real
authentication/ownership and conflict handling at that boundary. visitorId is
only a local identifier and must never authorize cloud access. Schema migrations
belong in the adapter's load boundary; unknown versions currently fail closed.
No SDK, cloud authentication, database or Scrapbook UI is included here.
