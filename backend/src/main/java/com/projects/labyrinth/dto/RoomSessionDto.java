package com.projects.labyrinth.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RoomSessionDto {
    private String roomCode;
    private String userName;
    private String playerToken;
    private boolean host;
}
