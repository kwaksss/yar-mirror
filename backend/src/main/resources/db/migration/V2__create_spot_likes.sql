-- 스팟 좋아요. spots 에 컬럼을 두지 않고 사용자-스팟 쌍을 행으로 저장한다.
CREATE TABLE spot_likes (
    user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    spot_id    BIGINT      NOT NULL REFERENCES spots (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_spot_likes PRIMARY KEY (user_id, spot_id)
);

-- 스팟별 좋아요 수를 셀 때 쓴다. PK 는 user_id 가 앞이라 spot_id 조회에 쓰이지 않는다.
CREATE INDEX idx_spot_likes_spot_id ON spot_likes (spot_id);
