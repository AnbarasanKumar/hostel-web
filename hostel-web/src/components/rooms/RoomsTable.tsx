import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

export default function RoomsTable(props: Record<string, any>) {
  const { isFlatMode, isAdmin, loading, rooms, getRoomTypeName, getRoomTypeColor, openEditRoom, handleDelete, page, pageSize, totalCount, pageNumbers, currentPage1Based, totalPages, setPage } = props;
  return (
            <div className="rm-table-container">
              <div className="rm-table-scroll overflow-x-auto" role="region" aria-label="Scrollable rooms table" tabIndex={0}>
                <table className="rm-table">
                  <thead>
                    <tr>
                      {/* Flat-based property: FLAT column comes first, then the room number. */}
                      {isFlatMode && <th>FLAT</th>}
                      <th>ROOM NO.</th>
                      <th>ROOM TYPE</th>
                      <th>BRANCH</th>
                      <th className="text-center">BEDS</th>
                      <th className="text-center">OCCUPIED</th>
                      <th className="text-center">AVAILABLE</th>
                      <th>STATUS</th>
                      {isAdmin && <th>ACTIONS</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={(isAdmin ? 8 : 7) + (isFlatMode ? 1 : 0)} className="text-center py-12 text-slate-600">Loading rooms...</td></tr>
                    ) : rooms.length === 0 ? (
                      <tr><td colSpan={(isAdmin ? 8 : 7) + (isFlatMode ? 1 : 0)} className="text-center py-12 text-slate-600">No rooms found.</td></tr>
                    ) : (
                      rooms.map((room: any) => {
                        const typeName  = getRoomTypeName(room.totalBeds, room.hostelType);
                        const typeColor = getRoomTypeColor(typeName);

                        return (
                          <tr key={room.id}>
                            {isFlatMode && (
                              <td>
                                <div className="rm-branch-name">{room.flatName && room.flatName !== "N/A" ? room.flatName : "-"}</div>
                              </td>
                            )}
                            <td><span className="rm-col-number">{room.roomNumber}</span></td>
                            <td>
                              <span className="rm-type-badge" style={{ background: typeColor.bg, color: typeColor.color }}>
                                {typeName}
                              </span>
                            </td>
                            <td>
                              <div className="rm-branch-name">{room.unitName || "-"}</div>
                            </td>
                            <td className="text-center"><span className="rm-count">{room.totalBeds}</span></td>
                            <td className="text-center"><span className="rm-count">{room.occupied}</span></td>
                            <td className="text-center"><span className="rm-count">{room.available}</span></td>
                            <td>
                              <div className={`rm-status-badge ${room.status === 'Occupied' ? 'occupied' : room.status === 'Partially Occupied' ? 'partially' : 'available'}`}>
                                <div aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${room.status === 'Occupied' ? 'bg-green-500' : room.status === 'Partially Occupied' ? 'bg-orange-500' : 'bg-blue-500'}`}></div>
                                {room.status}
                              </div>
                            </td>
                            {isAdmin && (
                              <td>
                                <div className="flex gap-2">
                                  {/* Lighthouse: "Buttons do not have an accessible name" â€” icon-only edit/delete */}
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="outline"
                                    aria-label={`Edit room ${room.roomNumber}`}
                                    title="Edit"
                                    className="w-8 h-8 rounded-lg bg-white border-slate-200 hover:bg-slate-50 shadow-none"
                                    onClick={() => openEditRoom(room)}
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                                  </Button>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        type="button"
                                        size="icon"
                                        variant="outline"
                                        aria-label={`Delete room ${room.roomNumber}`}
                                        title="Delete"
                                        className="w-8 h-8 rounded-lg bg-white border-slate-200 hover:bg-slate-50 shadow-none"
                                      >
                                        <Trash2 className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="rounded-2xl">
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Delete Room {room.roomNumber}?</AlertDialogTitle>
                                        <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDelete(room.id)} className="bg-red-600 hover:bg-red-700 rounded-lg">Delete</AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rm-pagination">
                <div className="rm-page-info">
                  Showing {rooms.length === 0 ? 0 : page * pageSize + 1} to {Math.min((page + 1) * pageSize, totalCount)} of {totalCount} rooms
                </div>

                <nav aria-label="Pagination" className="rm-page-controls">
                  <Button
                    type="button"
                    size="icon" variant="outline" className="w-8 h-8 rounded-lg"
                    aria-label="Previous page"
                    disabled={page === 0} onClick={() => setPage(p => Math.max(p - 1, 0))}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </Button>

                  {pageNumbers.map((p, idx) =>
                    p === "..." ? (
                      <span key={`ellipsis-${idx}`} className="rm-page-ellipsis" aria-hidden="true">
                        <MoreHorizontal className="h-4 w-4" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        key={p}
                        aria-label={`Page ${p}`}
                        aria-current={p === currentPage1Based ? "page" : undefined}
                        className={`rm-page-btn ${p === currentPage1Based ? "active" : ""}`}
                        onClick={() => setPage(p - 1)}
                      >
                        {p}
                      </button>
                    )
                  )}

                  <Button
                    type="button"
                    size="icon" variant="outline" className="w-8 h-8 rounded-lg"
                    aria-label="Next page"
                    disabled={currentPage1Based >= totalPages} onClick={() => setPage(p => Math.min(p + 1, totalPages - 1))}
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </nav>
              </div>
            </div>
  );
}
