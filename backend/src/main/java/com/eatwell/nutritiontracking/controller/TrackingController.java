package com.eatwell.nutritiontracking.controller;

import com.eatwell.nutritiontracking.model.TrackingEntry;
import com.eatwell.nutritiontracking.service.TrackingService;
import com.eatwell.usermanagement.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tracking")
public class TrackingController {
    private final TrackingService tracking;
    private final UserService users;
    public TrackingController(TrackingService tracking, UserService users) {
        this.tracking = tracking;
        this.users = users;
    }
    @GetMapping public List<TrackingEntry> list(@RequestParam(required=false) LocalDate date,
                                                @RequestParam(required=false) String userId,
                                                @RequestHeader(value = "Authorization", required = false) String authorization) {
        String activeUserId = activeUserId(authorization, userId);
        return tracking.listForUser(activeUserId, date == null ? LocalDate.now() : date);
    }
    @GetMapping("/totals") public Map<String, Double> totals(@RequestParam(required=false) LocalDate date,
                                                             @RequestParam(required=false) String userId,
                                                             @RequestHeader(value = "Authorization", required = false) String authorization) {
        return tracking.totalsForUser(activeUserId(authorization, userId), date == null ? LocalDate.now() : date);
    }
    @PostMapping
    public ResponseEntity<TrackingEntry> add(@RequestBody TrackingEntry entry,
                                             @RequestParam(required = false) String userId,
                                             @RequestHeader(value = "Authorization", required = false) String authorization) {
        entry.setUserId(activeUserId(authorization, userId));
        TrackingService.SaveResult result = tracking.add(entry);
        return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK).body(result.entry());
    }
    @PostMapping("/custom")
    public ResponseEntity<TrackingEntry> addCustom(@RequestBody TrackingEntry entry,
                                                   @RequestParam(required = false) String userId,
                                                   @RequestHeader(value = "Authorization", required = false) String authorization) {
        entry.setUserId(activeUserId(authorization, userId));
        TrackingService.SaveResult result = tracking.addCustom(entry);
        return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK).body(result.entry());
    }
    @PutMapping("/{id}") public TrackingEntry update(@PathVariable String id, @RequestBody TrackingEntry entry,
                                                     @RequestParam(required = false) String userId,
                                                     @RequestHeader(value = "Authorization", required = false) String authorization) {
        return tracking.update(id, activeUserId(authorization, userId), entry);
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id, @RequestParam(required = false) String userId,
                       @RequestHeader(value = "Authorization", required = false) String authorization) {
        tracking.deleteForUser(id, activeUserId(authorization, userId));
    }
    private String activeUserId(String authorization, String requestedUserId) {
        String activeUserId = users.profile(bearerToken(authorization)).getId();
        if (requestedUserId != null && !requestedUserId.equals(activeUserId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tracking data belongs to another user.");
        }
        return activeUserId;
    }
    private String bearerToken(String authorization) {
        if (authorization == null || !authorization.regionMatches(true, 0, "Bearer ", 0, 7)) {
            throw new UserService.InvalidCredentialsException();
        }
        return authorization.substring(7).trim();
    }
}
